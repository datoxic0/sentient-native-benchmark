import { z } from 'zod';

export const PayloadSchema = z.object({
  type: z.enum(['START', 'WARMUP']),
  iterations: z.number().positive(),
});

export type WorkerPayload = z.infer<typeof PayloadSchema>;

export type WorkerResult = {
  ms: number;
  ops: number;
  sum?: number;
  error?: string;
};

self.onmessage = (e: MessageEvent) => {
  try {
    const payload = PayloadSchema.parse(e.data);
    
    if (payload.type === 'WARMUP') {
      let dummy = new Uint32Array(10);
      dummy[0] = 1;
      self.postMessage({ type: 'WARMUP_DONE' });
      return;
    }
    
    if (payload.type === 'START') {
      const t0 = performance.now();
      
      const arrSize = 100_000;
      let sum = 0;
      for (let i = 0; i < payload.iterations; i++) {
        const a = new Uint32Array(arrSize);
        a[0] = i;
        a[arrSize >> 1] = i * 2;
        a[arrSize - 1] = i * 3;
        sum += a[0] + a[arrSize - 1];
      }
      
      const t1 = performance.now();
      
      self.postMessage({ ms: t1 - t0, ops: payload.iterations, sum } as WorkerResult);
    }
  } catch (error: any) {
    self.postMessage({ error: error.message || 'Worker Internal Error' });
  }
};
