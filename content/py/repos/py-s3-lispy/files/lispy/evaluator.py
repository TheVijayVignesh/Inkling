"""Evaluate expressions. Procedures made with `lambda` are closures: they remember the environment they were created in."""

from lispy.env import Env
from lispy.errors import LispTypeError
from lispy.reader import Symbol


class Lambda:
    def __init__(self, params, body, env):
        self.params = params
        self.body = body
        self.env = env

    def __call__(self, *args):
        if len(args) != len(self.params):
            raise LispTypeError(f"expected {len(self.params)} arguments, got {len(args)}")
        return evaluate(self.body, Env(self.params, args, self.env))

    def __repr__(self):
        return f"<lambda ({' '.join(self.params)})>"


def truthy(value):
    """Only #f is false, as in Scheme."""
    return value is not False


def evaluate(x, env):
    match x:
        case Symbol(name=name):
            return env.lookup(name)
        case [Symbol(name="quote"), datum]:
            return datum
        case [Symbol(name="if"), test, then, orelse]:
            return evaluate(then if truthy(evaluate(test, env)) else orelse, env)
        case [Symbol(name="define"), Symbol(name=name), expr]:
            env.define(name, evaluate(expr, env))
            return None
        case [Symbol(name="set!"), Symbol(name=name), expr]:
            env.assign(name, evaluate(expr, env))
            return None
        case [Symbol(name="lambda"), params, body]:
            names = [p.name for p in params]
            return Lambda(names, body, env.root())
        case [Symbol(name="begin"), *forms]:
            result = None
            for form in forms:
                result = evaluate(form, env)
            return result
        case [function, *arguments]:
            procedure = evaluate(function, env)
            if not callable(procedure):
                raise LispTypeError(f"not a procedure: {procedure!r}")
            return procedure(*[evaluate(arg, env) for arg in arguments])
        case _:
            return x
