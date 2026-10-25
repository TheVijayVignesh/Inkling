from tally import Tally


def main():
    t = Tally()
    for bucket in (0, 2, 2):
        t.add(bucket)
    print("total", t.total())
    print("largest", t.largest())


if __name__ == "__main__":
    main()
