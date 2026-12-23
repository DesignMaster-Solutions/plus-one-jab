# Plus One Jab: your pet's jab today, and one more for a rescue

*On the day an owner pays the vet, they pay for the same treatment for one rescued animal. A small model finds the animals whose listing says they are ill now.*

A rescuer has already paid for the kitten's flu medicine and has no time to write an appeal. The need sits in her adoption listing, in one sentence that nobody turns into a request.

Somewhere else, an owner is paying for their own cat's jab. They know what it costs and why it matters. Plus One Jab puts the two together.

**Try it:** [plus-one-jab.designmaster.workers.dev](https://plus-one-jab.designmaster.workers.dev). No login. Paste any listing text in the Rescuer tab and it is read on the spot.

## Who pays, and where the money goes

1. **The owner** says what their pet had today and the price. They see one animal with a need its rescuer has confirmed. They pay the same amount again, or add RM 5 to a shared pot for that treatment.
2. **The rescuer** pastes a listing. The model reads it, then the rescuer answers one question: what does this animal still need?
3. **The clinic** treats the animal and uses the voucher, once.

The money is meant to go to the vet clinic, never to a person. The rescuer gains a bill she no longer has to pay.

The pot belongs to the treatment, not to an animal. When it fills, it pays for the animal on screen. If an animal no longer needs help, no gift is stuck with it.

**Simulated:** payments, clinic payouts, the clinic and the animals' stories. The six photos are real starter-data animals, credited on the page and unrelated to the stories. **Real:** the matching, the voucher rules and the model reading new text.

## What the data says

The PetFinder.my Adoption Prediction data has 14,993 listings.

- 49.3% are marked as missing a vaccination, a deworming or both. The form already says so, and we use no model for it.
- 6.8% mention an illness or injury in the text. **78% of those are marked "Healthy" on the form.**

Those mentions are the hard part. "Has flu" and "had flu, now fine" share the same keyword, and only one of them needs money today.

## The model

**Labels first.** We took 300 passages, one per rescuer, and labelled each: does this animal still need care now? The labels and the rule for choosing the cutoff were committed before any model scored them. 280 were clear and 50 of those were in need.

**A teacher.** Qwen3-4B, an open model, answered yes or no on a laptop. It ranks well, but we wanted a page with no GPU and no paid API.

**A student.** The teacher scored 1,111 other listings. A ridge regression on words and word pairs learned from those scores. It has 5,318 terms, occupies 134,072 bytes and takes about 0.02 ms per listing on our laptop. No rescuer from the labelled passages was in its training set.

| Reader, same 280 passages | Average precision [95% interval] | Questions to find 80% of animals in need |
|---|---|---|
| Keyword list | 0.286 [0.205, 0.368] | 146 |
| **Student, on the live page** | **0.416 [0.313, 0.554]** | **101** |
| Teacher, Qwen3-4B | 0.724 [0.582, 0.846] | 64 |

The last column is the one a rescue group would feel: how many rescuers must be asked before most of the ill animals are found.

**Where it fails**

- As a yes/no flag, the student does **not** beat keywords. On the held-out half both flagged 61 passages: the student found 22 of 27 animals in need, keywords found 23.
- Its gain is in the order. In a simulation it saved 45 questions, but the 95% interval runs from -6 to 86, so the saving is not yet certain.
- Most mistakes over all 280 are false flags: 76, against 8 animals missed. About a third of the falsely flagged listings say the animal has recovered or is healthy.

So the model never decides. Every rescuer is asked, flagged or not, and the score only sets who is asked first. No owner sees an animal before its rescuer has answered.

The notebook runs end to end on Kaggle and fails if the model it trains differs from the one the page serves. The teacher's scores are loaded from a file, not recomputed there.

## What it costs and what it could raise

| Per month | 1,000 active users | 10,000 active users |
|---|---|---|
| Hosting and inference | US$ 5 (about RM 21) | US$ 5 (about RM 21) |
| Raised if 1% of payments add RM 5 | RM 13 | RM 130 |
| Raised if 7% add RM 5 | RM 92 | RM 920 |
| Raised if 1% pay for a whole second treatment | RM 85 | RM 850 |

The 10,000-user estimates are rounded to the nearest RM 10. The US$ 5 is Cloudflare's minimum plan, at 20 calls per user a month. It leaves out storage and Durable Object running time, which we have not measured. Amounts raised are after a 1.5% e-wallet fee.

- **How often owners pay.** We use 2.2 dewormings a year, from [a survey of 5,001 owners in five European countries](https://doi.org/10.1186/s13071-018-3149-1), plus one vaccination a year, which is our assumption.
- **How many say yes.** eBay customers asked for US$ 1 at checkout gave 7% to 22% of the time (Horn and Karlan 2018, as cited by [Sudbury and Vossler](https://volweb.utk.edu/~cvossler/files/Checkout%20Charity%20Manuscript%20(accepted).pdf)). RM 5 is a similar amount. The 1% rows are assumptions.

At 1,000 users the total is small: RM 92 is about one and a half jabs, and at 1% the RM 5 gifts alone do not cover hosting. They do from 1.6% of payments. The cost stays almost flat as users grow, so this belongs inside a site that already has the audience. These figures assume that every active user owns a pet and opens the page when they pay. No Malaysian owner has been asked yet.

## Safeguards

The server refuses:

- an animal whose rescuer has not confirmed a need
- a need that is already paid
- a voucher used twice
- the same listing text twice
- amounts outside RM 5 to RM 500
- more than 60 calls a minute from one address

Pasted text is shown as plain text, so a listing cannot inject code. An ill animal is offered a vet visit instead of a jab, because vets usually wait for recovery before vaccinating.

Between equal matches, the need confirmed last is shown first. Three abuses are **not** covered: a rescuer who answers again to move up, two rescuers posting reworded copies of one listing, and a clinic that confirms treatments it never gave. Before real money moves, clinics would need to be checked by PetFinder.my or a shelter.

## Limitations

- One reader, an AI model (Claude) and not a vet, wrote the labels and the teacher's prompt. No person has checked them.
- 50 animals in need is a small sample, which is why the intervals are wide.
- The listings come from an old competition dataset. Today's may read differently.
- Listings are Malaysian and results were not split by language.

## What we would do next

Ask owners at one clinic which offer they would take, RM 5 or a whole treatment. Then run the 4B model once per new listing in a nightly batch, because the table shows how much a better reader would save.
