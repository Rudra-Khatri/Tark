"""Bounded arithmetic checks for ML ratios and metrics. Never pass user text to eval or sympify."""
import re
from sympy import Rational

def number(s):
    s = s.lower().replace("−", "-").replace("×", "*").replace("÷", "/").strip()
    if len(s) > 60:
        return None
    if s.endswith("%"):
        inner = re.fullmatch(r"([+-]?\d{1,6}(?:\.\d{1,6})?)%", s)
        if not inner:
            return None
        return Rational(inner[1]) / 100
    match = re.fullmatch(
        r"([+-]?\d{1,9}(?:\.\d{1,8})?)(?:\s*([*/])\s*([+-]?\d{1,9}))?", s
    )
    if not match:
        return None
    a, op, b = match.groups()
    value = Rational(a)
    if op == "*":
        value *= int(b)
    if op == "/":
        if int(b) == 0:
            return None
        value /= int(b)
    return value

def compare(reference, student):
    a, b = number(reference), number(student)
    if a is not None and b is not None:
        return a == b
    return None
