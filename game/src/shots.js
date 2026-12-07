// THE SILT LANTERN — staged screenshot states.
//
// Each shot is a list of real engine actions played from the start state,
// so a screenshot can never show a world the game cannot reach: the
// journal count, tide, inventory, and dialogue in every frame are the
// ledger the engine computed, not props arranged for the camera. The
// renderer freezes the final action's feedback bundle (pop, burst, flash,
// journal badge) at its peak for the still.

export const SHOTS = {
  hero: {
    file: '1-hero.png',
    label: 'HERO',
    // Mid-game yard: key found, shed opened, oil in hand, wick still in
    // the shed. The opening goal line speaks; the oil flask is selected
    // so the cursor pill names the next verb at the dark lantern post.
    actions: ['search_crate', 'unlock_shed', 'enter_shed', 'take_oil', 'exit_shed'],
    select: 'oil',
    dialogueFrom: 'opening',
    popFrom: null,
    niaX: 470,
    niaPose: 'stand',
    rainTicks: 40,
  },
  feedback: {
    file: '2-feedback.png',
    label: 'FEEDBACK',
    // The pickup bundle frozen at its peak: wick taken first so the oil
    // flask lands last — pop, burst, flash ring, glowing slot, and the
    // journal ticking 2/5 to 3/5 all say the same event.
    actions: ['search_crate', 'unlock_shed', 'enter_shed', 'take_wick', 'take_oil'],
    select: null,
    dialogueFrom: 4,
    popFrom: 4,
    niaX: 470,
    niaPose: 'reach',
    rainTicks: 40,
  },
  dialogue: {
    file: '3-dialogue.png',
    label: 'DIALOGUE',
    // Lantern lit, Miso remembering it, crank just pulled from the barrel:
    // her memory line and its two replies carry the frame while the
    // + CRANK HANDLE pop proves the fourth chain item.
    actions: [
      'search_crate', 'unlock_shed', 'enter_shed', 'take_wick', 'take_oil',
      'exit_shed', 'fit_wick', 'pour_oil', 'light_lantern', 'talk_miso',
      'search_barrel',
    ],
    select: null,
    dialogueFrom: 9,
    popFrom: 10,
    niaX: 470,
    niaPose: 'stand',
    rainTicks: 40,
  },
  climax: {
    file: '4-climax.png',
    label: 'CLIMAX',
    // The whole chain cashed in: gate open on three turns, rope tied,
    // bell rung, ferry entering the lit channel under the banner.
    actions: [
      'search_crate', 'unlock_shed', 'enter_shed', 'take_wick', 'take_oil',
      'take_rope', 'exit_shed', 'fit_wick', 'pour_oil', 'light_lantern',
      'talk_miso', 'search_barrel', 'goto_gate', 'fit_crank',
      'crank_wheel', 'crank_wheel', 'crank_wheel', 'tie_rope', 'ring_bell',
    ],
    select: null,
    dialogueFrom: 18,
    popFrom: null,
    banner: 'FERRY COMING',
    niaX: 392,
    niaPose: 'bell',
    rainTicks: 40,
  },
};

export const SHOT_ORDER = ['hero', 'feedback', 'dialogue', 'climax'];
