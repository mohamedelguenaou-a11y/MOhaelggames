/**
 * THE LAST NIGHT — 30-Minute Psychological Survival Horror
 * 5 Chapters · Evidence Tracking · 2 Distinct Endings · 1998 Project Hollow Story
 */
window.TLN_STORY = {
  chapters: [
    {
      num: 1,
      id: "arrival",
      title: "THE ARRIVAL",
      duration: "5 MIN",
      summary: "Arrive in Blackwood Village, inspect the abandoned car, and follow the anonymous letter to Saint Mary Orphanage."
    },
    {
      num: 2,
      id: "orphanage",
      title: "THE ORPHANAGE",
      duration: "7 MIN",
      summary: "Explore Reception, Children's Bedrooms, and the Dining Room for old photos, keys, and the 04:19 incident clue."
    },
    {
      num: 3,
      id: "investigation",
      title: "THE INVESTIGATION",
      duration: "6 MIN",
      summary: "Unlock the Director's Office, crack the wall safe, uncover the secret archive key, and hear how Project Hollow began."
    },
    {
      num: 4,
      id: "basement",
      title: "THE BASEMENT",
      duration: "7 MIN",
      summary: "Descend to Level B1, evade THE WATCHER, recover hidden laboratory evidence, and collect all three breaker fuses."
    },
    {
      num: 5,
      id: "lastnight",
      title: "THE LAST NIGHT",
      duration: "5 MIN",
      summary: "Restore electricity, uncover the final truth behind Subject 04 and your family, and escape through the emergency exit."
    }
  ],

  zones: [
    {
      id: "village",
      name: "Blackwood Village",
      subtitle: "Chapter 1 · Outskirts — 2026",
      fogDensity: 0.044,
      fogColor: 0x090d11,
      ambience: "outdoor"
    },
    {
      id: "entrance",
      name: "Orphanage Entrance",
      subtitle: "Saint Mary — Est. 1954",
      fogDensity: 0.042,
      fogColor: 0x090c10,
      ambience: "outdoor"
    },
    {
      id: "reception",
      name: "Reception Area",
      subtitle: "Main Lobby Hub",
      fogDensity: 0.046,
      fogColor: 0x07080a,
      ambience: "indoor"
    },
    {
      id: "bedrooms",
      name: "Children's Bedrooms",
      subtitle: "West Wing",
      fogDensity: 0.052,
      fogColor: 0x06070a,
      ambience: "indoor"
    },
    {
      id: "dining",
      name: "Dining Room",
      subtitle: "East Wing",
      fogDensity: 0.048,
      fogColor: 0x070709,
      ambience: "indoor"
    },
    {
      id: "archive",
      name: "Secret Archive",
      subtitle: "Hidden Records Room",
      fogDensity: 0.054,
      fogColor: 0x080709,
      ambience: "indoor"
    },
    {
      id: "office",
      name: "Director's Office",
      subtitle: "North Administration",
      fogDensity: 0.05,
      fogColor: 0x060608,
      ambience: "indoor"
    },
    {
      id: "basement",
      name: "Underground Basement",
      subtitle: "Service Level B1",
      fogDensity: 0.058,
      fogColor: 0x050708,
      ambience: "basement"
    },
    {
      id: "lab",
      name: "Secret Laboratory",
      subtitle: "Project Hollow — Sector B2",
      fogDensity: 0.042,
      fogColor: 0x050b0c,
      ambience: "lab"
    }
  ],

  items: {
    key_director: {
      id: "key_director",
      name: "Brass Director's Key",
      type: "key",
      desc: "Tarnished brass key tagged 'ADMIN — NORTH'. Unlocks the Director's Office."
    },
    key_archive: {
      id: "key_archive",
      name: "Archive Brass Key",
      type: "key",
      desc: "Small engraved key hidden behind the Director's desk. Unlocks the Secret Archive off the Dining Room."
    },
    key_basement: {
      id: "key_basement",
      name: "Iron Basement Key",
      type: "key",
      desc: "Heavy rusted key sealed inside the safe. Opens the NW stairwell to Level B1."
    },
    fuse_1: {
      id: "fuse_1",
      name: "Breaker Fuse I",
      type: "fuse",
      desc: "High-voltage ceramic fuse (20A) from the Reception Desk."
    },
    fuse_2: {
      id: "fuse_2",
      name: "Breaker Fuse II",
      type: "fuse",
      desc: "High-voltage ceramic fuse (20A) from the Dining Room counter."
    },
    fuse_3: {
      id: "fuse_3",
      name: "Breaker Fuse III",
      type: "fuse",
      desc: "High-voltage ceramic fuse (20A) from the Basement storage corner."
    },
    battery: {
      id: "battery",
      name: "Alkaline Battery",
      type: "battery",
      desc: "Restores flashlight charge immediately."
    }
  },

  evidenceIds: [
    "doc_lure_letter",
    "doc_photo_1998",
    "doc_project_memo",
    "doc_director_confession",
    "doc_secret_archive",
    "doc_subject04"
  ],

  documents: {
    doc_lure_letter: {
      id: "doc_lure_letter",
      title: "Anonymous Letter — The Lure",
      meta: "Evidence 1 · Abandoned Car Hood (Blackwood)",
      evidence: true,
      cinematic: "The letter wasn't a warning. Someone wanted you to come back.",
      body: [
        "ADAM CARTER —",
        "Your parents lied to you for twenty-eight years. The children who vanished from Saint Mary Orphanage in 1998 did not die in a fire.",
        "Your true family name is buried beneath the floorboards of Blackwood. Come alone after dark. The gate is already unlocked.",
        "Postscript typed at the bottom: 'WE LEFT THE PORCH LAMP ON FOR YOU. DO NOT TURN BACK.'"
      ]
    },
    doc_letter: {
      id: "doc_letter",
      title: "Adam's Note — October 2026",
      meta: "Personal Journal · Village Gate",
      body: [
        "If anyone finds this, I drove north to Blackwood after receiving that unsigned envelope.",
        "The engine stalled just past the wooden sign. Now the headlights won't turn off and the road behind me feels wrong.",
        "Whatever happened in 1998, the answers are inside Saint Mary Orphanage ahead."
      ]
    },
    doc_ledger: {
      id: "doc_ledger",
      title: "Saint Mary Visitor Ledger",
      meta: "Reception Desk · Final Entries (1998)",
      body: [
        "April 17, 1998 — Dr. Miriam Carter, Chief Researcher (B1 Access)",
        "April 18, 1998 — Thomas Carter, Acoustic Telemetry (B1 Access)",
        "April 19, 1998 — EMERGENCY EVACUATION. ALL DOORS SEALED.",
        "Marginal note scratched in red ink: 'Three 20A fuses are needed to restore Level B1 and open the Emergency Exit below.'"
      ]
    },
    doc_photo_1998: {
      id: "doc_photo_1998",
      title: "Scorched 1998 Photograph",
      meta: "Evidence 2 · Children's Bedrooms",
      evidence: true,
      cinematic: "On the back of the photo, two tiny handprints are pressed in black soot.",
      body: [
        "A yellowed photograph of the nursery wing taken one week before the 1998 disappearance.",
        "Standing in the doorway behind the iron beds is a tall figure blurred like static.",
        "Handwritten note on the back: 'Miriam and Thomas took Subject 04 before midnight. They erased his twin from every file. Remember 04:19.'"
      ]
    },
    doc_child_diary: {
      id: "doc_child_diary",
      title: "Torn Diary Page",
      meta: "Children's Bedrooms · Unsigned",
      body: [
        "The tall man doesn't sleep when the lights go out. He stands between the beds where the wallpaper peels.",
        "When the baby cries, he touches the cold glass downstairs and whispers a single time: four nineteen.",
        "Nurse Ellen hid the Director's brass key by the crib so he wouldn't lock us in."
      ]
    },
    doc_clock_note: {
      id: "doc_clock_note",
      title: "Incident Log Fragment",
      meta: "Dining Room · April 1998",
      body: [
        "At exactly 04:19 AM, every clock inside Saint Mary froze. The plates shattered, the power surged, and the reception bell rang on its own.",
        "Director Hale changed the office safe combination that same morning to the four digits on the Dining Room clock: 0419.",
        "A locked Archive room sits behind the Dining Room's north wall."
      ]
    },
    doc_project_memo: {
      id: "doc_project_memo",
      title: "Project Hollow — Memo #14",
      meta: "Evidence 3 · Director's Office",
      evidence: true,
      cinematic: "The anonymous letter used the exact same typewriter ribbon as this memo.",
      body: [
        "MEMORANDUM — TO: Director Hale",
        "FROM: Dr. Miriam Carter & Thomas Carter",
        "The Director's acoustic experiment crossed the threshold at 04:19. Subject 00 (Julian) dissolved into a persistent shadow anomaly — THE WATCHER.",
        "Subject 04 (Adam) survived unharmed. We are taking him south under our name. If anyone ever mails a letter to lure him back, seal the exit below."
      ]
    },
    doc_director_confession: {
      id: "doc_director_confession",
      title: "Director Hale's Last Letter",
      meta: "Evidence 4 · Wall Safe (0419)",
      evidence: true,
      cinematic: "Director Hale wrote your name on the envelope long before you turned 22.",
      body: [
        "I am the one who kept your address locked inside this safe. Twenty-eight years from now, if I am gone, my dead-man's mail will still reach you.",
        "Miriam and Thomas thought they saved you from Project Hollow. They didn't know that without Subject 04 returning to the chamber, the anomaly beneath Saint Mary can never be silenced.",
        "Take this Iron Basement Key. Forgive me, Adam — I lured you here to finish what I started."
      ]
    },
    doc_secret_archive: {
      id: "doc_secret_archive",
      title: "Hidden Archive — Staff Roster",
      meta: "Evidence 5 · Secret Archive Room",
      evidence: true,
      cinematic: "You finally understand why the orphanage was never demolished.",
      body: [
        "BLACKWOOD COUNTY SEALED RECORD — FILE #1998-B",
        "14 children were evacuated alive on April 19, 1998. Only TWO records were legally scrubbed from the state registry:",
        "  • Subject 00 — JULIAN (Status: Missing / Containment B2)",
        "  • Subject 04 — ADAM (Adopted illegally by Dr. M. & T. Carter)",
        "The villagers didn't vanish by accident — the county paid them to leave Blackwood empty so no one would ever hear the basement humming."
      ]
    },
    doc_maintenance: {
      id: "doc_maintenance",
      title: "Basement Breaker Notice",
      meta: "Service Level B1 · Safety Plate",
      body: [
        "WARNING: Lab Security Door #08 and the North Emergency Exit require full 3-phase power (60A).",
        "Insert all three ceramic 20A fuses into the east wall panel:",
        "  • Fuse I — Reception Desk area",
        "  • Fuse II — East Dining Wing",
        "  • Fuse III — Basement Storage Corner"
      ]
    },
    doc_subject04: {
      id: "doc_subject04",
      title: "SUBJECT 04 — FINAL RECORD",
      meta: "Evidence 6 · Secret Laboratory",
      evidence: true,
      cinematic: "The emergency exit bolts retract. It is time to leave Saint Mary — forever.",
      unlocksExit: true,
      body: [
        "DESIGNATION: Subject 04 — 'ADAM CARTER'",
        "TWIN DESIGNATION: Subject 00 — 'JULIAN' (The Watcher)",
        "FINAL LOG: During the 04:19 surge, Julian stepped inside the containment field to shield his younger brother Adam.",
        "Director Hale sent the anonymous letter years later to draw Adam back as a replacement. Instead, THE WATCHER stood between you and the trap.",
        "The Emergency Exit at the north-east corner of the Laboratory is now UNLOCKED. Open it to decide your ending."
      ]
    }
  },

  tapes: {
    tape_lullaby: {
      id: "tape_lullaby",
      title: "Cassette Tape #1 — The Nursery",
      meta: "Recorded April 14, 1998",
      lines: [
        "[STATIC] ...Nurse Ellen speaking. Bed 3 is empty again.",
        "The boys say a tall shadow stands where the wallpaper peels.",
        "Shine your flashlight directly at it if it gets close. It hates the beam...",
        "[MUSIC BOX CHIME] ...Look for the scorched photograph near the beds."
      ]
    },
    tape_nurse: {
      id: "tape_nurse",
      title: "Cassette Tape #2 — 04:19",
      meta: "Recorded April 19, 1998",
      lines: [
        "[CLANG] The plates just flew off the serving counter!",
        "Look at the Dining Room clock—frozen at four nineteen. Zero-four-one-nine.",
        "There is a hidden archive behind the north wall once you find the Director's spare key."
      ]
    },
    tape_director: {
      id: "tape_director",
      title: "Cassette Tape #3 — Director Hale",
      meta: "Recorded April 20, 1998",
      lines: [
        "If you're listening to this, Adam, my letter reached you in 2026.",
        "Yes—I sent it. Project Hollow began as a cure for grief, and it became a prison.",
        "The Carters stole you to save you. Your brother stayed behind in the dark."
      ]
    },
    tape_final: {
      id: "tape_final",
      title: "Cassette Tape #4 — Miriam Carter",
      meta: "Recorded April 19, 1998 — Lab B2",
      lines: [
        "Thomas, grab Adam! The containment glass is cracking!",
        "Julian took the surge so his little brother could live a normal life.",
        "Read Subject 04's file on the exam table, then open the Emergency Exit."
      ]
    }
  },

  endings: {
    true: {
      eyebrow: "True Ending · Complete Investigation",
      title: "The Truth Behind Saint Mary",
      paragraphs: [
        "As the steel emergency exit groans open into Blackwood's pale dawn fog, you pause and look back through the observation glass.",
        "With the full dossier clutched to your chest, the truth is undeniable: Director Hale's anonymous letter was a trap to drag Subject 04 back into Project Hollow—and THE WATCHER was your brother Julian, keeping you alive long enough to expose the cover-up.",
        "For the first time in twenty-eight years, the red emergency bulbs steady and go quiet. Julian bows his shadowed head once, fading peacefully into the hum of the dying laboratory as you step out into the morning."
      ]
    },
    incomplete: {
      eyebrow: "Alternate Ending · Unanswered Questions",
      title: "Blind Escape",
      paragraphs: [
        "You slam through the emergency exit and sprint down the muddy trail away from Saint Mary, refusing to look back.",
        "You survived the night—yet whole chapters of 1998 remain missing from your case notes. You never uncovered who mailed the anonymous letter or why the county left Blackwood empty.",
        "Far behind you, high above the orphanage porch, a tall silhouette steps behind the cracked glass and watches your headlights vanish into the trees. Explore again and collect at least 5 of 6 Evidence files to unlock the True Ending."
      ]
    }
  },

  safeCode: "0419"
};
