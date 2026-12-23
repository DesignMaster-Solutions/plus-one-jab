"""Monthly cost of the page against what it could raise, per 1,000 active users. Run: python3 src/cost.py

Sources, all read on 23 Dec 2026:
- hosting: developers.cloudflare.com, Workers and Durable Objects pricing pages
- dewormings a year: 2.3 for dogs, 2.2 for cats, 5,001 owners in five European countries (doi 10.1186/s13071-018-3149-1)
- who gives when asked: 7% to 22% of eBay customers for a US$ 1 ask at checkout (Horn and Karlan 2018,
  as cited by Sudbury and Vossler, "Checking Out Checkout Charity"; the original was not read)
- payment fees: billplz.com/pricing, Basic plan
- exchange rate: 4.1755 RM per US$, api.frankfurter.app, 22 Dec 2026
"""
CALLS = 20              # assumption: API calls per active user a month. One full walk (owner, rescuer, clinic) made 6
READ_MS = 0.021         # measured on an M5 Max with node, one listing read by site/reader.js
RM = 4.1755
CHIP = 5                # RM, as in site/prices.js: about US$ 1.20
JAB, WORM = 60, 20      # RM, demo prices in site/prices.js
JABS, WORMS = 1, 2.2    # a year. One jab is an assumption; the lower of the two published deworming averages
FPX = lambda gift: 1.25          # online banking, flat
WALLET = lambda gift: gift * .015


def dollars(users):
    """Workers Paid. It bills Worker requests, Worker CPU and Durable Object requests; page files are free."""
    calls = users * CALLS
    over = lambda used, included: max(0, used - included) / 1e6
    return 5 + over(calls, 10e6) * .30 + over(calls * READ_MS, 30e6) * .02 + over(calls, 1e6) * .15


def chips(share, fee, users=1000):
    """RM a month left after fees when this share of paid jabs and dewormings adds one small gift."""
    return users * (JABS + WORMS) / 12 * share * (CHIP - fee(CHIP))


def matches(share, fee, users=1000):
    """The same, when the owner pays for a whole second one."""
    return users / 12 * share * (JABS * (JAB - fee(JAB)) + WORMS * (WORM - fee(WORM)))


if __name__ == "__main__":
    assert dollars(1000) == 5 and 5 < dollars(100_000) < 6
    assert abs(chips(.10, lambda _: 0) - 1000 * 3.2 / 12 * .10 * 5) < 1e-9
    assert abs(matches(.01, lambda _: 0) - 1000 / 12 * .01 * (60 + 2.2 * 20)) < 1e-9
    for users in (1000, 10_000, 100_000):
        print(f"{users:>7} users: {users * CALLS / 30:>9,.0f} calls a day, US$ {dollars(users):.2f} a month")
    hosting = dollars(1000) * RM
    print(f"\nRM a month per 1,000 users, after fees (hosting: RM {hosting:.0f})      wallet  online banking")
    for share in (.01, .07, .22):
        print(f"  RM {CHIP} gift, {share:.0%} of payments {chips(share, WALLET):>37.0f} {chips(share, FPX):>15.0f}")
    for share in (.01, .02):
        print(f"  a whole second one, {share:.0%} of payments {matches(share, WALLET):>26.0f} {matches(share, FPX):>15.0f}")
    print(f"\nHosting is covered once {hosting / chips(1, WALLET):.1%} of payments add RM {CHIP}")
    print(f"One whole second treatment is worth {matches(1, WALLET) / chips(1, WALLET):.1f} small gifts")
