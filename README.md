# Plus One Jab

A rescuer is saving up for a kitten's first vaccine. At checkout, an owner can cover the same shot they just bought for their own pet, or put RM 5 into a shared pot.

[Try the demo](https://plus-one-jab.designmaster.workers.dev/) · [Watch the walkthrough](https://youtu.be/AouVLoQga0M) · [Read the writeup](writeup.md)

The clinic, stories and payments are simulated. Matching, text scoring, confirmation and voucher redemption run on the server. Each browser gets a separate demo room. Please use invented listings and leave out personal details.

## Reproduce the walkthrough

1. Click **Start the demo again**. In **Owner**, pay RM 60 for Tofu. Find another animal and add RM 5. The vaccination pot moves from RM 50 to RM 55.
2. In **Rescuer**, add a cat named Luna. Paste the following example and select **Read the listing**.

   > Found her under a car last night. She has flu, her eyes are swollen and the vet wants to see her again on Friday.

3. The model puts Luna first with an estimated 60% chance of an ongoing need. Select **Vet visit** to confirm. In **Owner**, choose **Cat** and **Vet visit** to see her story. Pay RM 60 and copy the voucher code.
4. In **Clinic**, enter Luna's code twice. Only the first redemption succeeds. Reload to see the recorded status.

## Check the numbers

Run `npm test` with Node.js 22 and `python3 src/cost.py` with Python 3. The tests use synthetic listings. No billing account or API key is needed. To run the application locally with the Cloudflare Workers runtime, use `npx wrangler dev` and open the local address it prints.

The [validation notebook](notebook/plus-one-jab.ipynb) checks that the fitted model matches the 5,318 terms in [model.json](site/model.json). On Kaggle, look for `designmasterdms/plus-one-jab` under the writeup's project files. Kaggle controls the visibility of the attached notebook and its inputs through the deadline.
(https://www.kaggle.com/code/designmasterdms/plus-one-jab) contains the validation and checks that the fitted model matches the 5,318 terms in [model.json](site/model.json). A [copy of the notebook](notebook/plus-one-jab.ipynb) is here for inspection. The attachments follow Kaggle's competition visibility schedule.

The public code includes no original listings or photo files. The live demo credits the six example photos from PetFinder.my Adoption Prediction on Kaggle. A local checkout works without photos. Participants with access to the starter competition may use `sh src/photos.sh` with the Kaggle CLI and ImageMagick installed to restore them.

## How it works

- [The reader](site/reader.js) scores a short passage using words and word pairs. Its score orders the questions. A rescuer confirms every need.
- [Room logic](room.js) matches confirmed needs, manages pots by treatment and checks vouchers.
- [The Worker](worker.js) keeps sessions separate and limits requests. A demo room expires after seven days without changes.
- The [writeup](writeup.md) lists limitations, errors and assumptions behind the simulated fundraising estimates.
