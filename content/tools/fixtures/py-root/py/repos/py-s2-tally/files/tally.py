"""Counts events in three buckets."""

BUCKETS = 3


class Tally:
    def __init__(self):
        self.counts = [0] * BUCKETS

    def add(self, bucket):
        if 0 <= bucket < BUCKETS:
            self.counts[bucket] += 1

    def total(self):
        return self.counts[0] + self.counts[1]

    def largest(self):
        return max(self.counts)
