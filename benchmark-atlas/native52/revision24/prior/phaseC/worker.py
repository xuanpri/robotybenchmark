"""Policy process. Input: plain public instruction plus exactly five raw color arrays."""
import sys,json
import numpy as np
from vision import predict
stream=sys.stdin.buffer
for line in stream:
    prompt=json.loads(line)
    data=stream.read(5*512*320*3)
    f=np.frombuffer(data,dtype=np.uint8).reshape(5,-1,3)
    print(json.dumps(predict(prompt,f),allow_nan=False,default=float),flush=True)
