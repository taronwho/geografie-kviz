import glob,os,shutil
A=sorted(glob.glob('va/*.jpg'));B=sorted(glob.glob('vb/*.jpg'))
seq=[A[0]]*30+A+[A[-1]]*36+A[::-1]+[A[0]]*14+B+[B[-1]]*40+B[::-1]+[B[0]]*20
shutil.rmtree('vv',ignore_errors=True);os.mkdir('vv')
for i,f in enumerate(seq): os.symlink(os.path.abspath(f),f'vv/{i:04d}.jpg')
print(len(seq)/30)
