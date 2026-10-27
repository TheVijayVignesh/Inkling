"""Environments: a dict of names plus a link to the enclosing environment."""

from lispy.errors import LispNameError


class Env:
    def __init__(self, params=(), args=(), parent=None):
        self.vars = dict(zip(params, args))
        self.parent = parent

    def find(self, name):
        """The innermost environment that defines `name`."""
        env = self
        while env is not None:
            if name in env.vars:
                return env
            env = env.parent
        raise LispNameError(f"unbound symbol: {name}")

    def lookup(self, name):
        return self.find(name).vars[name]

    def define(self, name, value):
        self.vars[name] = value

    def assign(self, name, value):
        self.find(name).vars[name] = value

    def root(self):
        env = self
        while env.parent is not None:
            env = env.parent
        return env

    def __contains__(self, name):
        try:
            self.find(name)
        except LispNameError:
            return False
        return True
