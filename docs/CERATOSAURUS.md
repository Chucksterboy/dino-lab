# Ceratosaurus capabilities

The [Ceratosaurus data](../src/data/raw/native-ceratosaurus.json) describes EVRIMA build 27525491. Check the ability grants, cooked effects and game rules together when updating it. The guide uses the selected growth, condition and age for the charged bite and sprint values. Combat Arena continues to calculate direct hits and bleed separately.

## Bile and bacterial bites

`OnEat` checks that food is at or below 99%. A rotten carcass or a loose piece with `RottenAmount` above 0.95 adds 0.30 to the Cerato’s reserve, capped at 1. A qualifying bite costs 0.10. The game uses the reserve **before** spending it to calculate the dose.

`ServerTryToApplyBacterialBite` scales the dose by the attacker’s weight divided by the victim’s weight. With charge time measured from mouth opening, the calculation for a valid hit is

```text
charge fraction = clamp(charge seconds / 4, 0, 1)
dose = clamp(0.5 × reserve × weight ratio × (1 + charge fraction), 0.03, 1)
```

Directional bites use zero charge. The victim’s `AddBacteria` caps buildup at 1 and compares it with current food divided by max food. It must **exceed** that fraction to trigger a vomit attempt. The attempt clears the buildup even when the cooldown prevents vomiting. Another Ceratosaurus ignores the bacteria. `ApplyVomit` also excludes hatchlings below 25% growth.

## Vomit sickness

`ApplyVomit` starts the normal cooldown at a random 15–45 seconds. The first sickness lasts 300 seconds. A repeat while sick adds 60 seconds per previous vomit to `VomitSickRemainingTime`. Recovery clears the counter. For example, a second vomit 40 seconds into the first sickness leaves 320 seconds, assuming no treatment.

`GE_VomitingForced` applies a 0.8 multiplier to maximum food, water and stamina. The immediate losses are separate. Food is capped at one quarter of original capacity, water at one quarter of current capacity and stamina at 80% of current capacity. Stored nutrients lose 20%. `GE_VomitingRevertTick` has a one-second period and an infinite duration policy. The sickness timer controls recovery. `GA_Salt` references this recovery effect. The developers also describe nutrient gain, eating while sick and salt licks in [patch 0.11.57.02](https://store.steampowered.com/news/posts/?appids=376210&enddate=1696052571&feed=steam_community_announcements).

## Holding or tapping the secondary attack

`GA_CeratoMouth` distinguishes a tap from a hold after 0.2 seconds. Holding opens the jaws. `GetSpecialDamageMultiplier` returns 1 + 1.3 × charge fraction. Full charge takes four seconds from mouth opening, or approximately 4.2 seconds from pressing the button. While the jaws are open, movement speed scales by 0.9. `GetStaminaDecay` adds a cost after six seconds open.

Three short releases within eight seconds trigger the manual sequence. The final stage uses `ManualVomitDelay` of 0.5 seconds, then `GE_CeratoVomitingForced` and a separate 60-second cooldown. This consumes 20% of current food and water and can accelerate decay on a nearby carcass. The manual effect has no sickness modifiers.

## Minimum food for manual vomiting

The short-release check in EVRIMA build 27525491 reads current hunger and exits below **200 units**. Ceratosaurus has a base food capacity of **0.33 units per kilogram**. The required fraction is 200 divided by that capacity. The card uses the selected weight and rounds the food percentage up to the next tenth so players have enough food at the displayed value.

| Growth | Weight | Base capacity | Minimum food shown |
| --- | ---: | ---: | ---: |
| 50% | 600 kg | 198 units | Too small |
| 51% | 630 kg | 207.9 units | 96.3% |
| 69% | 1,222 kg | 403.26 units | 49.6% |
| 75% or fully grown Frail | 1,450 kg | 478.5 units | 41.8% |
| Fully grown Prime | 1,950 kg | 643.5 units | 31.1% |

Both weight curves run linearly from 600 kg at 50% growth to 975 kg at 62.5%. A full stomach first reaches 200 units at approximately 606.06 kg, or 50.202% growth. The first whole growth percentage with enough capacity is 51%. With a half-full stomach, the weight requirement is about 1,212.12 kg. The target's bacterial vomit check uses a different rule.

### Evidence in the installed client

The Ceratosaurus constructor sets its hunger capacity factor to 0.33 at RVA `0x5BFF7C1`. The growth update reads weight at `0x5C58B4A`, multiplies it by this factor at `0x5C58B56` and sets original and current maximum hunger at `0x5C58BAB` and `0x5C58BD6`. The manual mouth action checks `GetHunger` against 200 at `0x5A8F224` through `0x5A8F231`. Equality qualifies. The percentage assumes standard capacity and does not account for custom server overrides.
