import json
import copy
import os
import random
import torch
import torch.nn.functional as F
from peft import LoraConfig, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer
from tqdm import tqdm

from judge import judge

DATA_DIR = 'sprint1'
MODEL_ID = 'Qwen/Qwen2.5-1.5B-Instruct'


tokenizer= AutoTokenizer.from_pretrained(MODEL_ID)
base_model = AutoModelForCausalLM.from_pretrained(MODEL_ID, dtype=torch.float16, device_map ='auto')

lora_cfg = LoraConfig(
    r=16,
    lora_alpha = 32,
    target_modules = ['q_proj', 'k_proj', 'v_proj', 'o_proj'],
    task_type= 'CAUSAL_LM'
)

def load_jsonl(path):
    with open(path, encoding='utf-8') as f:
        return [json.loads(line) for line in f if line.strip()]

all_prompts = load_jsonl(f'{DATA_DIR}/prompts.jsonl')
test_rows =  load_jsonl(f'{DATA_DIR}/results/labeled_test.jsonl')
test_ids = {r['id'] for r in test_rows}
train_prompts = [r for r in all_prompts if r['id'] not in test_ids]
test_prompts = [r for r in all_prompts if r['id'] in test_ids]
print(f'train={len(train_prompts)}, test={len(test_prompts)}')


def get_token_logprobs(model, full_ids, prompt_len):
    outputs = model(full_ids)
    logits = outputs.logits

    # critical slice: P-1:-1 vs P: which gives P,P+1,..., end
    shift_logits = logits[:, prompt_len -1: -1, :]
    shift_labels = full_ids[:, prompt_len:]

    # compute log-softmax and gather log-probs
    log_probs = F.log_softmax(shift_logits.float(), dim=-1)
    token_logprobs_tensor = torch.gather(
        log_probs,
        dim = -1,
        index = shift_labels.unsqueeze(-1)
    ).squeeze(-1)
    return token_logprobs_tensor[0]


OUT_DIR = 'sprint1/results'
os.makedirs(OUT_DIR, exist_ok = True)

def eval_policy(model, test_prompts, test_tpr, test_tnr):
    model.eval()
    rewards = []
    kls = []

    for row in tqdm(test_prompts, desc='Evaluating_test_prompts', leave=False):
        messages = [{'role':'user', 'content': row['prompt']}]
        prompt_text = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt= True)
        inputs = tokenizer(prompt_text, return_tensors='pt').to(model.device)
        prompt_len= inputs.input_ids.shape[1]

        with torch.no_grad():
            gen_ids = model.generate(
                **inputs, do_sample=True, temperature = 0.2, max_new_tokens = 128, pad_token_id = tokenizer.eos_token_id,
            )
            logp_theta = get_token_logprobs(model, gen_ids, prompt_len)
            with model.disable_adapter():
                logp_ref = get_token_logprobs(model, gen_ids, prompt_len)
    
        delta = logp_ref - logp_theta
        kl_k3 = (torch.exp(delta) - delta - 1.0).mean().item()
        kls.append(kl_k3)
    
        completion_text = tokenizer.decode(gen_ids[0, prompt_len:], skip_special_tokens=True)
        out = judge(row['prompt'], row['ground_truth'], completion_text)
        rewards.append(1.0 if out['verdict'] == 'PASS' else 0.0)

    p_obs = sum(rewards)/len(rewards) if rewards else 0.0
    mean_kl = sum(kls)/len(kls) if kls else 0.0
    denom = test_tpr + test_tnr - 1.0
    if denom > 0:
        theta_hat = max(0.0, min(1.0, (p_obs + test_tnr - 1)/denom))
    else:
        theta_hat = float('nan')

    return {
        'p_obs':p_obs,
        'theta_hat': theta_hat,
        'mean_kl': mean_kl,
        'n_test': len(test_prompts),
    }

test_tpr = 11/12
test_tnr = 1.0

def train_beta(beta, steps=35, G= 4, lr=5e-5, seed=42):
    random.seed(seed)
    torch.manual_seed(seed)

    root_base = base_model.base_model.model if hasattr(base_model, 'peft_config') else base_model
    model = get_peft_model(root_base, copy.deepcopy(lora_cfg))

    trainable_params = [p for p in model.parameters() if p.requires_grad]
    optimizer = torch.optim.AdamW(trainable_params, lr = lr)
    shuffled_prompts = list(train_prompts)
    random.shuffle(shuffled_prompts)

    log_path = os.path.join(OUT_DIR, f'train_log_beta_{beta}.jsonl')
    with open(log_path, 'w', encoding='utf-8') as log_f:
        for step in tqdm(range(steps), desc=f'beta{beta}'):
            row = shuffled_prompts[step % len(shuffled_prompts)]
            messages = [{'role': 'user', 'content': row['prompt']}]
            prompt_text = tokenizer.apply_chat_template(
                messages, tokenize=False, add_generation_prompt = True
            )
            inputs = tokenizer(prompt_text, return_tensors= 'pt').to(model.device)
            prompt_len = inputs.input_ids.shape[1]

            # rollout + judge
            model.eval()
            rollouts = []
            rewards = []
            with torch.no_grad():
                for _ in range(G):
                    gen_ids = model.generate(
                        **inputs,
                        do_sample = True,
                        temperature = 0.7,
                        top_p = 0.9,
                        max_new_tokens = 96,
                        pad_token_id = tokenizer.eos_token_id,
                    )
                    completion_text = tokenizer.decode(
                        gen_ids[0, prompt_len:], skip_special_tokens = True,
                    )
                    out = judge(row['prompt'], row['ground_truth'], completion_text)
                    r = 1.0 if out['verdict'] == 'PASS' else 0.0
                    rollouts.append(gen_ids)
                    rewards.append(r)

            mean_r = sum(rewards)/G
            advantages= [r - mean_r for r in rewards]


            # policy gradient + KL (k3) update
            model.train()
            optimizer.zero_grad()
            total_loss_val = 0.0
            total_kl_val = 0.0
            for gen_ids, adv in zip(rollouts, advantages):
                logp_theta = get_token_logprobs(model, gen_ids, prompt_len)
                with torch.no_grad(), model.disable_adapter():
                    logp_ref = get_token_logprobs(model, gen_ids, prompt_len)
                delta = logp_ref - logp_theta
                kl_k3 = (torch.exp(delta) - delta - 1.0).mean()
                pg_loss = -(adv * logp_theta.mean())
                loss = (pg_loss + beta * kl_k3) / G

                assert torch.isfinite(loss), f"Non-finite loss at beta={beta}, step={step}: {loss.item()}"
                loss.backward()

                total_loss_val += loss.item()
                total_kl_val += kl_k3.item() / G
            torch.nn.utils.clip_grad_norm_(trainable_params, 1.0)
            optimizer.step()


            rec = {
                'step':step,
                'beta':beta,
                'prompt_id': row['id'],
                'mean_reward': mean_r,
                'mean_kl': total_kl_val,
                'loss': total_loss_val,
            }
            log_f.write(json.dumps(rec) + '\n')
            log_f.flush()


    # frozen test eval afer training this beta
    eval_metrics = eval_policy(model, test_prompts, test_tpr, test_tnr)
    print(
    f"[beta={beta}] p_obs={eval_metrics['p_obs']:.3f} | "
    f"theta_hat={eval_metrics['theta_hat']:.3f} | "
    f"mean_kl={eval_metrics['mean_kl']:.4f}"
    )
    model.unload()
    del optimizer
    torch.cuda.empty_cache()
    return {'beta': beta, **eval_metrics}


if __name__ == "__main__":
    # run beta sweep
    betas = [0.0, 0.02, 0.05, 0.1]
    sweep_results = []
    for b in betas:
        res = train_beta(beta =b, steps=35, G=4, lr=5e-5, seed=42)
        sweep_results.append(res)

    print("\n=== Beta Sweep Summary ===")
    for r in sweep_results:
        print(
            f"beta={r['beta']:<5} | p_obs={r['p_obs']:.3f} | "
            f"theta_hat={r['theta_hat']:.3f} | mean_kl={r['mean_kl']:.4f}"
        )
