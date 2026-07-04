import { z } from 'zod';

export const PayloadSchema = z.object({
  type: z.enum(['START', 'WARMUP']),
  iterations: z.number().positive(),
});

export type WorkerPayload = z.infer<typeof PayloadSchema>;

export type WorkerResult = {
  ms: number;
  ops: number;
  error?: string;
};

self.onmessage = (e: MessageEvent) => {
  try {
    const payload = PayloadSchema.parse(e.data);
    
    if (payload.type === 'WARMUP') {
      let x = 0;
      for(let i=0; i<Math.min(payload.iterations * 0.1, 1000); i++) {
        x = (x + i) | 0; 
        x ^= (x<<1);
      }
      self.postMessage({ type: 'WARMUP_DONE' });
      return;
    }
    
    if (payload.type === 'START') {
      const t0 = performance.now();
      let x = 0;
      for (let i = 0; i < payload.iterations; i++) {
        x = (x + i) | 0; 
        x ^= (x<<1);
        x += Math.sin(i) + Math.cos(i);
      }
      const t1 = performance.now();
      
      self.postMessage({ ms: t1 - t0, ops: payload.iterations } as WorkerResult);
    }
  } catch (error: any) {
    self.postMessage({ error: error.message || 'Worker Internal Error' });
  }
};
