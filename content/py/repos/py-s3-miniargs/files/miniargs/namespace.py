"""The object a parse returns: one attribute per argument."""


class Namespace:
    def __init__(self, **values):
        self.__dict__.update(values)

    def __repr__(self):
        items = ", ".join(f"{key}={value!r}" for key, value in sorted(vars(self).items()))
        return f"Namespace({items})"

    def __eq__(self, other):
        if not isinstance(other, Namespace):
            return NotImplemented
        return vars(self) == vars(other)

    def __contains__(self, name):
        return name in vars(self)
