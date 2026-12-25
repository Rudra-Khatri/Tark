"""Bounded arithmetic only. Never pass student text to eval or sympify."""
import re
from sympy import Rational, symbols, solve

def number(s):
    s=s.lower().replace("−","-").replace("×","*").replace("÷","/").strip()
    if len(s)>60:return None
    match=re.fullmatch(r"(?:x\s*=\s*)?([+-]?\d{1,9}(?:\.\d{1,8})?)(?:\s*([*/])\s*([+-]?\d{1,9}))?\s*(a|d|m|kwh|ω|°|square units)?",s)
    if not match:return None
    a,op,b,unit=match.groups()
    value=Rational(a)
    if op=="*":value*=int(b)
    if op=="/":
        if int(b)==0:return None
        value/=int(b)
    return value,unit

def compare(reference,student):
    a,b=number(reference),number(student)
    if a and b:return a==b
    match=re.fullmatch(r"x = ±(\d{1,4})",reference)
    if match:
        n=int(match[1])
        x=symbols('x')
        values=set(solve(x*x-n*n,x))
        clean=student.lower().replace("−","-").replace("+/-","±").replace(" ","").replace("x=","")
        if re.fullmatch(r"±\d{1,4}",clean):return int(clean[1:])==n
        vals=re.split(r",|and|or|और",clean)
        if len(vals)<=3 and all(re.fullmatch("[+-]?[0-9]{1,4}",v) for v in vals):
            return set(map(int,vals))==values
    return None
