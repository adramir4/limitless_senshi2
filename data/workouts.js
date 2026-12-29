/* ==========================================================================
   Limitless Senshi — Static Data Module
   - 3-Day Standing-Only, Zero-Equipment Split (4-Tier Progression Ladders)
   - Verified Form Video Links
   - Monster of the Week Roster
   - Daily Micro-JP Vocab Deck
   - Offline Foods Database (per 100g) & Starter Meal Presets
   - Default Reward Shop & Mentor Lines
   ========================================================================== */

(function (global) {
  'use strict';

  const WORKOUT_DAYS = [
    {
      day: 1,
      code: 'DAY 1',
      title: 'Special Grade Legs & Lines',
      subtitle: 'Standing ballet lines, glute sculpt, and effortless lower-body control.',
      focusStat: 'GRACE',
      mentorIntro:
        'Long lines, tall spine, zero floor mats. Let your balance do the flexing while gravity stays on read.',
      optionalStretch: [
        'Standing Quad Pull (hold wall if needed) — 30s each side',
        'Standing Figure-4 Glute Stretch (hands on wall) — 30s each side',
        'Wall Calf & Achilles Lengthener — 30s each side'
      ]
    },
    {
      day: 2,
      code: 'DAY 2',
      title: 'Upper Body, Posture & Core Control',
      subtitle: 'Sculpted shoulders, regal posture, and rotational standing core power.',
      focusStat: 'STR',
      mentorIntro:
        'Shoulders back, ribs stacked, infinite aura. Every wall rep builds crisp silhouette and effortless poise.',
      optionalStretch: [
        'Doorframe / Wall Chest Opener — 30s each side',
        'Standing Overhead Triceps & Lat Reach — 30s each side',
        'Gentle Standing Neck & Trap Release — 20s each side'
      ]
    },
    {
      day: 3,
      code: 'DAY 3',
      title: 'Full-Body Grace & Power',
      subtitle: 'Athletic tempo work, isometric grit, and single-leg elegance.',
      focusStat: 'STAM',
      mentorIntro:
        'Domain Expansion: Celestial Tempo. Flow smoothly, own every pause, and finish looking like the main character.',
      optionalStretch: [
        'Standing Hamstring Hinge Reach — 35s',
        'Standing Side-Body Crescent Moon Stretch — 25s each side',
        'Optional Floor Cool-Down: Seated Butterfly or Child’s Pose — 60s'
      ]
    }
  ];

  const WORKOUT_TEMPLATES = [
    /* ===================== DAY 1: SPECIAL GRADE LEGS & LINES ===================== */
    {
      exercise_id: 'd1_grand_plie',
      day: 1,
      name: 'Grand Plié (2nd/1st Pos Pulses)',
      stat_key: 'STR',
      video_url: 'https://www.youtube.com/shorts/HPtgZ_7Oyxw',
      video_label: 'Form Video (Grand Plié)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Inner thighs, quads, glutes, pelvic alignment',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Foundation Reps',
          sets: 3,
          reps: '12–15 reps',
          topReps: 15,
          tempo: '2-0-2',
          cue: 'Wide 2nd position, toes turned out ~45°, knees track over 2nd toe, torso upright like sliding down glass.'
        },
        {
          tier: 2,
          label: 'Tier 2 · Tempo & Bottom Pause',
          sets: 3,
          reps: '12–15 reps (3s lower + 2s pause)',
          topReps: 15,
          tempo: '3-2-2',
          cue: 'Lower slowly for 3 seconds, hold 2 crisp seconds at bottom without bouncing, squeeze glutes to rise.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Relevé & Pulse Leverage',
          sets: 3,
          reps: '12–15 reps + 10 bottom pulses',
          topReps: 15,
          tempo: '3-1-1',
          cue: 'Alternate lifting heels into relevé at bottom or stay on high relevé for final 10 controlled micro-pulses.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Special Grade Iso Hold',
          sets: 4,
          reps: '15 relevé pliés + 20s deep hold',
          topReps: 15,
          tempo: '3-2-1 + 20s hold',
          cue: 'Stay high on the balls of your feet in 2nd/1st position, crown lifted to the ceiling, finishing in a 20s starlight hold.'
        }
      ]
    },
    {
      exercise_id: 'd1_releve_calf',
      day: 1,
      name: 'Standing Relevé Calf Raises',
      stat_key: 'GRACE',
      video_url: 'https://www.youtube.com/watch?v=VArtkSV3eN0',
      video_label: 'Form Video (Standing Relevé)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Calves, ankle stability, ballet arches',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Parallel & 1st Pos Reps',
          sets: 3,
          reps: '15–20 reps',
          topReps: 20,
          tempo: '2-1-2',
          cue: 'Press straight up over big and second toes without sickling ankles; light fingertip touch on wall if needed.'
        },
        {
          tier: 2,
          label: 'Tier 2 · Slow Negative & Peak Pause',
          sets: 3,
          reps: '15–20 reps (2s peak, 3s lower)',
          topReps: 20,
          tempo: '3-2-1',
          cue: 'Pause 2 full seconds at maximum heel height, lower for 3 full seconds, barely kiss the floor.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Single-Leg Relevé',
          sets: 3,
          reps: '10–14 reps / side',
          topReps: 14,
          tempo: '2-1-2',
          cue: 'Working foot planted, opposite foot in clean coupé at ankle; rise tall without leaning into the wall.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Single-Leg + Top Iso Hold',
          sets: 4,
          reps: '12–15 / side + 15s high relevé hold',
          topReps: 15,
          tempo: '3-2-1 + 15s hold',
          cue: 'Arms in high 5th port de bras, complete all single-leg reps then float in a poised 15s balance hold.'
        }
      ]
    },
    {
      exercise_id: 'd1_lunge_passe',
      day: 1,
      name: 'Reverse Lunge → Passé Hold',
      stat_key: 'STR',
      video_url: 'https://www.youtube.com/watch?v=W7gmF42pCbM',
      video_label: 'Form Video (Lunge to Passé)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Glutes, quads, hip flexors, single-leg balance',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Step-Back Control',
          sets: 3,
          reps: '10–12 reps / side',
          topReps: 12,
          tempo: '2-0-2',
          cue: 'Step back softly into a lunge (back knee hovers off floor), drive through front heel to lift back toe to knee in passé.'
        },
        {
          tier: 2,
          label: 'Tier 2 · Tempo & 2s Passé Freeze',
          sets: 3,
          reps: '10–12 reps / side (3s lower, 2s passé)',
          topReps: 12,
          tempo: '3-1-2',
          cue: 'Descend for 3 counts, snap cleanly into passé with hips square and freeze 2 seconds without wobbling.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Passé Relevé Rise',
          sets: 3,
          reps: '10–12 reps / side (rise to relevé)',
          topReps: 12,
          tempo: '3-1-1',
          cue: 'At the top of each passé, lift your standing heel into relevé with ribs knitted and shoulders relaxed.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Limitless Passé Balance',
          sets: 4,
          reps: '12 / side + 15s relevé passé hold',
          topReps: 12,
          tempo: '3-2-1 + 15s hold',
          cue: 'Arms overhead in crown 5th position, finish final rep of each side with a 15s statuesque relevé passé hold.'
        }
      ]
    },
    {
      exercise_id: 'd1_arabesque_lifts',
      day: 1,
      name: 'Standing Arabesque Lifts',
      stat_key: 'GRACE',
      video_url: 'https://classpass.com/movements/arabesque',
      video_label: 'Alignment Guide (Arabesque)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Glute max, hamstrings, spinal extensors, posture',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Low Attitude / Arabesque Tap',
          sets: 3,
          reps: '12–15 reps / side',
          topReps: 15,
          tempo: '2-1-2',
          cue: 'Fingertips light on wall or counter, extend one leg straight behind with pointed toe; squeeze glute without dumping into lower back.'
        },
        {
          tier: 2,
          label: 'Tier 2 · Tempo Lift & Top Squeeze',
          sets: 3,
          reps: '12–15 reps / side (2s top pause)',
          topReps: 15,
          tempo: '2-2-3',
          cue: 'Lift leg without twisting pelvis open excessively, pause 2 seconds at height, lower for 3 seconds without touching down.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Hands-Free Center Arabesque',
          sets: 3,
          reps: '12–15 reps / side (free balance)',
          topReps: 15,
          tempo: '2-2-2',
          cue: 'Step away from the wall; reach front arm long ahead and side arm wide for classic sailor-senshi line.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Relevé Arabesque + Iso Hold',
          sets: 4,
          reps: '12 / side + 15s arabesque hold',
          topReps: 12,
          tempo: '2-2-2 + 15s hold',
          cue: 'Complete 12 high controlled lifts, then hold peak arabesque for 15s (option to rise onto standing relevé).'
        }
      ]
    },
    {
      exercise_id: 'd1_side_battement',
      day: 1,
      name: 'Standing Side Leg Extensions / Battement',
      stat_key: 'GRACE',
      video_url: 'https://www.youtube.com/watch?v=YvLneRU9BlA',
      video_label: 'Form Video (Side Leg Extensions)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Glute medius, outer hip, obliques, standing stability',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Tendu to Low Lift',
          sets: 3,
          reps: '12–15 reps / side',
          topReps: 15,
          tempo: '2-1-2',
          cue: 'Stand tall, ribs stacked over hips; brush leg out to the side cleanly without leaning torso away.'
        },
        {
          tier: 2,
          label: 'Tier 2 · Slow Développé & Pause',
          sets: 3,
          reps: '12–15 reps / side (3s lower)',
          topReps: 15,
          tempo: '2-2-3',
          cue: 'Draw foot up through passé, extend straight to the side, pause 2 seconds, then resist gravity for 3 seconds down.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Hands-Free Hover Pulses',
          sets: 3,
          reps: '12 reps + 10 top pulses / side',
          topReps: 12,
          tempo: '2-1-2',
          cue: 'No wall support; keep working foot hovering off the floor between reps, then pulse 10 times at peak height.'
        },
        {
          tier: 4,
          label: 'Tier 4 · High Side Extension Hold',
          sets: 4,
          reps: '12 / side + 15s extension hold',
          topReps: 12,
          tempo: '2-2-2 + 15s hold',
          cue: 'Arms in 2nd position, lift to max clean height with tall spine, finishing in a 15-second poised hold.'
        }
      ]
    },

    /* ===================== DAY 2: UPPER BODY, POSTURE & CORE ===================== */
    {
      exercise_id: 'd2_wall_pushups',
      day: 2,
      name: 'Wall Push-Ups',
      stat_key: 'STR',
      video_url: 'https://www.muscleandstrength.com/exercises/wall-push-up',
      video_label: 'Form Guide (Wall Push-Ups)',
      equipment: 'Standing · Wall Only',
      target_muscles: 'Chest, shoulders, triceps, anterior core',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Crisp Wall Push-Ups',
          sets: 3,
          reps: '12–16 reps',
          topReps: 16,
          tempo: '2-0-2',
          cue: 'Hands shoulder-width at chest height, body in one rigid plank line from crown to heels, elbows angled ~45°.'
        },
        {
          tier: 2,
          label: 'Tier 2 · 3s Negative & Hover Pause',
          sets: 3,
          reps: '12–16 reps (3s lower + 2s pause)',
          topReps: 16,
          tempo: '3-2-1',
          cue: 'Walk feet back slightly for deeper lean, lower slowly for 3s, pause 2s an inch from the wall, drive cleanly away.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Diamond / Archer Leverage',
          sets: 3,
          reps: '10–14 reps (close or archer shift)',
          topReps: 14,
          tempo: '3-1-1',
          cue: 'Shift weight toward one working arm (archer wall push-up) or narrow hands into diamond grip on toes.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Single-Arm Offset + Iso Hold',
          sets: 4,
          reps: '8–12 / side + 15s mid-range hold',
          topReps: 12,
          tempo: '3-2-1 + 15s hold',
          cue: 'One-arm wall push-ups (free hand behind back, hips square) finishing each side with a 15s mid-bend hover hold.'
        }
      ]
    },
    {
      exercise_id: 'd2_port_de_bras',
      day: 2,
      name: 'Standing Arm Port de Bras / Iso-Tension Circles',
      stat_key: 'GRACE',
      video_url: 'https://www.youtube.com/watch?v=cvx06snMQ3A',
      video_label: 'Posture Reference (Shoulder Alignment)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Deltoids, rotator cuff, upper back, sculpted arms',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Ballet Arm Lines & Circles',
          sets: 3,
          reps: '30–40s continuous flow',
          topReps: 40,
          tempo: 'Smooth control',
          cue: 'Float arms from 1st → 5th → 2nd with soft elbows and depressed shoulders, plus 15 small forward/back circles.'
        },
        {
          tier: 2,
          label: 'Tier 2 · Slow Iso-Tension Press',
          sets: 3,
          reps: '45s (imagine moving through honey)',
          topReps: 45,
          tempo: '3-2-3',
          cue: 'Create internal tension through palms and lats as if pressing through thick cursed energy—never let traps shrug up.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Relevé Port de Bras Pulses',
          sets: 3,
          reps: '50–60s (relevé + palms up/down pulses)',
          topReps: 60,
          tempo: 'Continuous',
          cue: 'Rise onto balls of feet in 1st position while alternating 2nd-position pulses, overhead reaches, and W-squeezes.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Special Grade 75s Arm Burn',
          sets: 4,
          reps: '75s continuous + 15s 2nd-pos hold',
          topReps: 75,
          tempo: 'Non-stop + 15s hold',
          cue: 'Keep arms above shoulder line for the full sequence without dropping; finish in a razor-sharp 15s starlight T-hold.'
        }
      ]
    },
    {
      exercise_id: 'd2_wall_angels',
      day: 2,
      name: 'Wall Angels',
      stat_key: 'GRACE',
      video_url: 'https://www.youtube.com/watch?v=cvx06snMQ3A',
      video_label: 'Form Video (Wall Angels)',
      equipment: 'Standing · Wall Only',
      target_muscles: 'Lower traps, rhomboids, thoracic mobility, royal posture',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Rib-Anchored Wall Slides',
          sets: 3,
          reps: '10–12 reps',
          topReps: 12,
          tempo: '2-1-2',
          cue: 'Feet 6 inches from wall, soften knees, keep tailbone, mid-back, and head touching wall while gliding arms from W to Y.'
        },
        {
          tier: 2,
          label: 'Tier 2 · 3s Glide & Top Squeeze',
          sets: 3,
          reps: '12–15 reps (3s up, 2s hold)',
          topReps: 15,
          tempo: '3-2-3',
          cue: 'Keep wrists and elbows light on the wall without flaring front ribs; hold 2 seconds at the highest clean Y reach.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Heel-Closer Wall Angels',
          sets: 3,
          reps: '12–15 reps (heels 2–3 in from wall)',
          topReps: 15,
          tempo: '3-2-3',
          cue: 'Step feet closer to the wall to increase thoracic demand while pressing lower back gently flat via abs.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Wall-Sit Angels + Overhead Hold',
          sets: 4,
          reps: '12–15 reps + 20s Y-hold',
          topReps: 15,
          tempo: '3-2-3 + 20s hold',
          cue: 'Perform crisp wall angels in a quarter squat against the wall and finish with a 20s braced Y-reach hold.'
        }
      ]
    },
    {
      exercise_id: 'd2_cross_crunch',
      day: 2,
      name: 'Standing Cross-Body Knee-to-Elbow Crunches',
      stat_key: 'STAM',
      video_url: 'https://www.youtube.com/watch?v=he4IhLc1d5k',
      video_label: 'Standing Core Cue Reference',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Obliques, rectus abdominis, hip flexors, coordination',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Crisp Alternating Crunches',
          sets: 3,
          reps: '16–20 total reps',
          topReps: 20,
          tempo: '1-1-1',
          cue: 'Fingertips light behind ears, exhale sharply as ribcage rotates toward opposite lifted knee—avoid pulling on neck.'
        },
        {
          tier: 2,
          label: 'Tier 2 · Single-Side Tempo Reps',
          sets: 3,
          reps: '12–15 reps / side (2s squeeze)',
          topReps: 15,
          tempo: '2-2-2',
          cue: 'Stay on one side for all reps, keeping working foot light/hovering between reps and squeezing obliques 2s at peak.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Long-Lever Straight-Leg Kick',
          sets: 3,
          reps: '12–15 reps / side (hand to foot)',
          topReps: 15,
          tempo: '2-1-2',
          cue: 'Extend arm overhead and kick opposite leg straight toward opposite hand with a tall spine and fierce exhale.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Hover Crunch + 15s Peak Hold',
          sets: 4,
          reps: '15 / side + 15s knee-to-elbow hold',
          topReps: 15,
          tempo: '2-2-2 + 15s hold',
          cue: 'Zero floor touch between reps on one side, then freeze elbow-to-knee in maximal oblique compression for 15s.'
        }
      ]
    },
    {
      exercise_id: 'd2_woodchoppers',
      day: 2,
      name: 'Standing Woodchoppers / Core Twists',
      stat_key: 'STR',
      video_url: 'https://www.youtube.com/watch?v=he4IhLc1d5k',
      video_label: 'Form Video (Standing Core Twists)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Obliques, transverse abdominis, rotational power',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Diagonal Reach & Chop',
          sets: 3,
          reps: '12–15 reps / side',
          topReps: 15,
          tempo: '2-0-2',
          cue: 'Clasp hands high over one shoulder, pivot back foot smoothly, and chop diagonally across opposite hip with braced abs.'
        },
        {
          tier: 2,
          label: 'Tier 2 · Explosive Chop + Slow Return',
          sets: 3,
          reps: '12–15 reps / side (3s return)',
          topReps: 15,
          tempo: '1-1-3',
          cue: 'Snap the diagonal chop with a sharp exhale, freeze 1 second at the bottom, and resist unwinding for 3 full seconds.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Split-Stance Anti-Rotation Chop',
          sets: 3,
          reps: '12–15 reps / side (split stance)',
          topReps: 15,
          tempo: '1-2-3',
          cue: 'Lock into a narrow split stance with hips squared forward so your core absorbs every ounce of rotational torque.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Single-Leg Chop + End-Range Hold',
          sets: 4,
          reps: '12 / side + 15s rotational brace',
          topReps: 12,
          tempo: '1-2-3 + 15s hold',
          cue: 'Balance on front leg (back toe barely floating), finish each side pressing palms together in a 15s isometric twist hold.'
        }
      ]
    },
    {
      exercise_id: 'd2_overhead_side_bend',
      day: 2,
      name: 'Standing Overhead Reach & Side Bend Hold',
      stat_key: 'GRACE',
      video_url: 'https://www.youtube.com/watch?v=he4IhLc1d5k',
      video_label: 'Standing Core Reference',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Lateral core, lats, quadratus lumborum, waist lines',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Crescent Moon Side Bends',
          sets: 3,
          reps: '10–12 reps / side',
          topReps: 12,
          tempo: '2-1-2',
          cue: 'Interlace fingers overhead, lengthen UP before arcing smoothly to the side as if between two panes of glass.'
        },
        {
          tier: 2,
          label: 'Tier 2 · 3s Arc & 2s Crescent Pause',
          sets: 3,
          reps: '10–12 reps / side (2s end hold)',
          topReps: 12,
          tempo: '3-2-2',
          cue: 'Keep ribs tucked and glutes softly engaged; pause 2s at full crescent curve, pull back to vertical using opposite oblique.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Narrow-Stance / Relevé Crescent',
          sets: 3,
          reps: '10–12 reps / side (heels lifted)',
          topReps: 12,
          tempo: '3-2-2',
          cue: 'Feet zipped together (or in relevé) to challenge lateral balance while lengthening through both arms.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Isometric Crescent Moon Hold',
          sets: 4,
          reps: '8 / side + 20s deep crescent hold',
          topReps: 8,
          tempo: '3-2-2 + 20s hold',
          cue: 'Finish each side holding a deep, active overhead crescent arc for 20s while breathing calmly through the ribcage.'
        }
      ]
    },

    /* ===================== DAY 3: FULL-BODY GRACE & POWER ===================== */
    {
      exercise_id: 'd3_tempo_squat_releve',
      day: 3,
      name: 'Tempo Squats → Relevé',
      stat_key: 'STR',
      video_url: 'https://www.youtube.com/watch?v=VArtkSV3eN0',
      video_label: 'Form Reference (Relevé Finish)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Quads, glutes, calves, full-body posture',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Crisp Squat to Heel Lift',
          sets: 3,
          reps: '12–15 reps',
          topReps: 15,
          tempo: '2-0-2',
          cue: 'Sit hips back cleanly with chest proud, stand tall and immediately sweep arms overhead as you rise onto toes.'
        },
        {
          tier: 2,
          label: 'Tier 2 · 3-1-1 Tempo Squat → Relevé',
          sets: 3,
          reps: '12–15 reps (3s down, 1s pause)',
          topReps: 15,
          tempo: '3-1-1',
          cue: 'Lower for 3 deliberate seconds, pause 1 second in parallel, drive smoothly into a tall 1-second relevé balance.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Heel-Elevated / Hover Squat',
          sets: 3,
          reps: '12–15 reps (stay in relevé)',
          topReps: 15,
          tempo: '3-2-1',
          cue: 'Initiate descent on the balls of your feet (relevé squat) for sleek quad definition and razor-sharp ankle control.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Limitless Squat + Dual Iso Hold',
          sets: 4,
          reps: '15 reps + 15s bottom + 15s relevé hold',
          topReps: 15,
          tempo: '3-2-1 + dual hold',
          cue: 'Own 15 tempo squats, sink into a 15s hover hold, then rise immediately into a 15s high-relevé crown balance.'
        }
      ]
    },
    {
      exercise_id: 'd3_curtsy_tendu',
      day: 3,
      name: 'Curtsy Lunge → Tendu',
      stat_key: 'GRACE',
      video_url: 'https://www.youtube.com/watch?v=W7gmF42pCbM',
      video_label: 'Form Reference (Ballet Lunge Flow)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Glute medius, inner thighs, quads, poise',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Smooth Curtsy to Side Tendu',
          sets: 3,
          reps: '10–12 reps / side',
          topReps: 12,
          tempo: '2-0-2',
          cue: 'Step back diagonally behind standing leg keeping hips square forward, then press up to point working toe cleanly to the side.'
        },
        {
          tier: 2,
          label: 'Tier 2 · 3s Curtsy & Crisp Hover Tendu',
          sets: 3,
          reps: '10–12 reps / side (3s lower)',
          topReps: 12,
          tempo: '3-1-2',
          cue: 'Take 3 full seconds descending into curtsy, pause 1s at the bottom, and lift the tendu 4 inches off the floor.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Curtsy → Side Battement Lift',
          sets: 3,
          reps: '10–12 reps / side (high lift)',
          topReps: 12,
          tempo: '3-1-1',
          cue: 'Flow directly from deep curtsy into a controlled side leg lift with arms opening smoothly into 2nd position.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Relevé Curtsy Flow + Hold',
          sets: 4,
          reps: '12 / side + 15s hover curtsy hold',
          topReps: 12,
          tempo: '3-2-1 + 15s hold',
          cue: 'Complete 12 flowing curtsy-to-battements, then hold the lowest hover curtsy for 15s with spine sparkling tall.'
        }
      ]
    },
    {
      exercise_id: 'd3_wall_sit',
      day: 3,
      name: 'Isometric Wall Sit',
      stat_key: 'STR',
      video_url: 'https://www.youtube.com/watch?v=9funz5oA4ZA',
      video_label: 'Form Video (Isometric Wall Sit)',
      equipment: 'Standing · Wall Only',
      target_muscles: 'Quads, glutes, mental grit, muscular endurance',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Classic 90° Wall Sit',
          sets: 3,
          reps: '30–40 sec hold',
          topReps: 40,
          tempo: 'Isometric',
          cue: 'Back flat on wall, knees stacked directly over ankles, thighs near parallel, hands off legs (cross chest or arms ahead).'
        },
        {
          tier: 2,
          label: 'Tier 2 · Extended 60s Wall Sit',
          sets: 3,
          reps: '45–60 sec hold',
          topReps: 60,
          tempo: 'Isometric',
          cue: 'Breathe slowly through the nose, press whole foot evenly into floor, and keep face serenely unbothered.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Alternating Relevé / March Wall Sit',
          sets: 3,
          reps: '45–60 sec (heel raises or marches)',
          topReps: 60,
          tempo: 'Isometric + Lift',
          cue: 'Hold 90° wall sit while smoothly lifting both heels into relevé or marching one foot 2 inches off the floor.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Single-Leg Special Grade Wall Sit',
          sets: 4,
          reps: '25–35 sec / leg',
          topReps: 35,
          tempo: 'Single-Leg Iso',
          cue: 'Extend one leg straight ahead (pointed toe!) while keeping pelvis level against the wall—pure Gojo energy.'
        }
      ]
    },
    {
      exercise_id: 'd3_good_mornings',
      day: 3,
      name: 'Standing Good Mornings',
      stat_key: 'STR',
      video_url: 'https://www.youtube.com/watch?v=61zbhuRiwQg',
      video_label: 'Form Video (Standing Good Mornings)',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Hamstrings, glutes, erector spinae, hip hinge mastery',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Hands-at-Temples Hip Hinge',
          sets: 3,
          reps: '12–15 reps',
          topReps: 15,
          tempo: '2-1-2',
          cue: 'Soft bend in knees, hinge hips straight back with flat regal back until hamstring tension peaks, squeeze glutes to stand.'
        },
        {
          tier: 2,
          label: 'Tier 2 · 3s Hinge + 2s Bottom Pause',
          sets: 3,
          reps: '12–15 reps (3s hinge, 2s hold)',
          topReps: 15,
          tempo: '3-2-1',
          cue: 'Keep elbows wide and chest open, hold 2 seconds parallel to floor feeling full hamstring length without rounding.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Overhead Long-Lever Hinge',
          sets: 3,
          reps: '12–15 reps (arms extended overhead)',
          topReps: 15,
          tempo: '3-2-2',
          cue: 'Extend arms straight past your ears to lengthen the torso lever—massive posterior chain and upper-back activation.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Staggered / B-Stance + Iso Hold',
          sets: 4,
          reps: '10–12 / side + 15s hinge hold',
          topReps: 12,
          tempo: '3-2-2 + 15s hold',
          cue: 'Place 85% weight on front foot, back toe perched like a kickstand, arms overhead; finish with a 15s flat-back hold.'
        }
      ]
    },
    {
      exercise_id: 'd3_hollow_march',
      day: 3,
      name: 'Standing Hollow-Body / March Hold',
      stat_key: 'STAM',
      video_url: 'https://www.youtube.com/watch?v=he4IhLc1d5k',
      video_label: 'Standing Core Reference',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Deep transverse abs, hip flexors, pelvic stability',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Slow Standing Hollow March',
          sets: 3,
          reps: '16–20 marches (8–10 / side)',
          topReps: 20,
          tempo: '2-1-2',
          cue: 'Reach arms high overhead, gently tuck ribs down toward pelvis, lift knee to hip height without leaning backward.'
        },
        {
          tier: 2,
          label: 'Tier 2 · 3-Second Knee-Up Freeze',
          sets: 3,
          reps: '12–16 marches (3s pause top)',
          topReps: 16,
          tempo: '1-3-2',
          cue: 'Hold each high knee for 3 crisp seconds while pressing palms together overhead to light up deep core bracing.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Straight-Leg Front Hold March',
          sets: 3,
          reps: '10–12 lifts / side (leg straight)',
          topReps: 12,
          tempo: '2-2-2',
          cue: 'Extend working leg straight in front (devant) with pointed toe while ribs stay knit and glute of standing leg locks.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Relevé Hollow March + 20s Hold',
          sets: 4,
          reps: '10 / side + 20s front leg hold',
          topReps: 10,
          tempo: '2-2-2 + 20s hold',
          cue: 'Finish each side holding your straight leg high in front (or knee locked above hip) for 20s with overhead reach.'
        }
      ]
    },
    {
      exercise_id: 'd3_t_balance',
      day: 3,
      name: 'Single-Leg T-Balance',
      stat_key: 'GRACE',
      video_url: 'https://classpass.com/movements/arabesque',
      video_label: 'Balance & Line Reference',
      equipment: 'Standing · No Equipment',
      target_muscles: 'Posterior chain, ankles, glute medius, Warrior-3 elegance',
      tiers: [
        {
          tier: 1,
          label: 'Tier 1 · Assisted Hinge-to-T Reps',
          sets: 3,
          reps: '8–10 reps / side (2s T pause)',
          topReps: 10,
          tempo: '2-2-2',
          cue: 'Hinge on one leg with arms out wide like wings (T-shape), hips level to floor, back leg straight from heel to crown.'
        },
        {
          tier: 2,
          label: 'Tier 2 · Free-Standing Tempo T-Balance',
          sets: 3,
          reps: '8–10 reps / side (3s down, 3s hold)',
          topReps: 10,
          tempo: '3-3-2',
          cue: 'No wall support; smoothly glide into horizontal T, freeze 3 calm seconds, return to tall passé without touching floor.'
        },
        {
          tier: 3,
          label: 'Tier 3 · Overhead Infinity Reach T-Balance',
          sets: 3,
          reps: '8–10 reps / side (arms overhead)',
          topReps: 10,
          tempo: '3-3-2',
          cue: 'Extend arms straight past ears into full Warrior 3 / Limitless arrow line, keeping back hip dialed down.'
        },
        {
          tier: 4,
          label: 'Tier 4 · Special Grade 25s T-Balance Hold',
          sets: 4,
          reps: '6 / side + 25s uninterrupted T-hold',
          topReps: 6,
          tempo: '3-2-2 + 25s hold',
          cue: 'Flow through 6 flawless single-leg T hinges then lock into an unshakeable 25-second celestial T-balance per side.'
        }
      ]
    }
  ];

  /* ===================== MONSTER OF THE WEEK ROSTER ===================== */
  const WEEKLY_BOSSES = [
    {
      id: 'boss_slump_curse',
      name: 'Slump-Grade Cursed Phantom',
      title: 'Siphon of Rounded Shoulders & Missed Meals',
      element: 'Gravity Curse',
      taunt: '“Why stand tall when the couch is right there?” — Banish it with 3 standing sessions and 7 crisp check-ins.',
      defeatLine: 'Exorcised in a burst of cyan starlight! Posture immaculate, Aura unbothered.'
    },
    {
      id: 'boss_midnight_craving',
      name: 'Eclipse Snack-Wraith',
      title: 'Harbinger of Low-Protein Chaos',
      element: 'Void Hunger',
      taunt: '“Skip your protein target just once, Senshi…” — Hit your macros and hold your relevé to shatter its barrier.',
      defeatLine: 'Shattered! Your protein consistency and grace just left it in stardust.'
    },
    {
      id: 'boss_inertia_youma',
      name: 'Domain Youma: Static Drift',
      title: 'Spirit of Broken Streaks & Half-Reps',
      element: 'Stagnation',
      taunt: '“Tomorrow is practically today, right?” — Show it why Limitless means showing up even on Low-Energy days.',
      defeatLine: 'Purified! Not even a low-energy curse can slow a Special Grade Senshi.'
    },
    {
      id: 'boss_velvet_mirage',
      name: 'Nebula Mirror Specter',
      title: 'Illusionist of Self-Doubt',
      element: 'Lunar Shadow',
      taunt: '“Are you really getting stronger without weights?” — Answer with tempo pauses, wall sits, and razor-sharp lines.',
      defeatLine: 'Moonlight Prism Victory! Your bodyweight control is officially untouchable.'
    },
    {
      id: 'boss_crimson_fatigue',
      name: 'Crimson Burnout Oni',
      title: 'Tempter of Ego-Lifting & Overtraining',
      element: 'Chaos Flame',
      taunt: '“Push brutal every day until you crash!” — Outsmart it with adaptive RPE tiers and calm recovery.',
      defeatLine: 'Outclassed! Precision always beats reckless chaos.'
    },
    {
      id: 'boss_starlight_chimera',
      name: 'Celestial Spiral Chimera',
      title: 'Special Grade Trial Boss',
      element: 'Starlight Rift',
      taunt: '“Let’s see if your balance survives my domain.” — Combine STR, GRACE, STAM, and INT to claim the crown.',
      defeatLine: 'Absolute Special Grade Triumph! Gojo himself would smirk at that form.'
    }
  ];

  /* ===================== DAILY MICRO-JP VOCAB DECK ===================== */
  const JP_VOCAB_DECK = [
    { jp: '姿勢', reading: 'しせい', romaji: 'shisei', meaning: 'posture / stance', example: '美しい姿勢を保つ (Keep an elegant posture)', tag: 'Form' },
    { jp: '無限', reading: 'むげん', romaji: 'mugen', meaning: 'limitless / infinity', example: '無限の可能性 (Limitless potential)', tag: 'JJK' },
    { jp: '戦士', reading: 'せんし', romaji: 'senshi', meaning: 'warrior / guardian', example: '星の戦士 (Guardian of the stars)', tag: 'Sailor' },
    { jp: '体幹', reading: 'たいかん', romaji: 'taikan', meaning: 'core (body trunk)', example: '体幹を意識する (Engage your core)', tag: 'Form' },
    { jp: '均衡', reading: 'きんこう', romaji: 'kinkō', meaning: 'balance / equilibrium', example: '片足で均衡を保つ (Hold balance on one leg)', tag: 'Grace' },
    { jp: '呼吸', reading: 'こきゅう', romaji: 'kokyū', meaning: 'breathing / breath', example: '深い呼吸で整える (Center with deep breaths)', tag: 'Calm' },
    { jp: '継続', reading: 'けいぞく', romaji: 'keizoku', meaning: 'consistency / continuation', example: '継続は力なり (Consistency is power)', tag: 'Stam' },
    { jp: '特級', reading: 'とっきゅう', romaji: 'tokkyū', meaning: 'special grade', example: '特級レベルの集中 (Special-grade focus)', tag: 'JJK' },
    { jp: '星屑', reading: 'ほしくず', romaji: 'hoshikuzu', meaning: 'stardust', example: '星屑のように輝く (Shine like stardust)', tag: 'Sailor' },
    { jp: '柔軟', reading: 'じゅうなん', romaji: 'jūnan', meaning: 'flexible / supple', example: '柔軟な動き (Supple, fluid movement)', tag: 'Grace' },
    { jp: '栄養', reading: 'えいよう', romaji: 'eiyō', meaning: 'nutrition / nourishment', example: '栄養バランスを整える (Balance your nutrition)', tag: 'Fuel' },
    { jp: '水分', reading: 'すいぶん', romaji: 'suibun', meaning: 'hydration / moisture', example: '水分補給を忘れずに (Don’t forget to hydrate)', tag: 'Fuel' },
    { jp: '蛋白質', reading: 'たんぱくしつ', romaji: 'tanpakushitsu', meaning: 'protein', example: '蛋白質をしっかり摂る (Hit your protein solidly)', tag: 'Fuel' },
    { jp: '優雅', reading: 'ゆうが', romaji: 'yūga', meaning: 'graceful / elegant', example: '優雅なライン (Graceful lines)', tag: 'Grace' },
    { jp: '領域', reading: 'りょういき', romaji: 'ryōiki', meaning: 'domain / territory', example: '自分の領域を守る (Protect your domain)', tag: 'JJK' },
    { jp: '集中', reading: 'しゅうちゅう', romaji: 'shūchū', meaning: 'focus / concentration', example: '一セットに集中 (Focus on one set at a time)', tag: 'Mind' },
    { jp: '回復', reading: 'かいふく', romaji: 'kaifuku', meaning: 'recovery / restoration', example: '回復もトレーニング (Recovery is training too)', tag: 'Stam' },
    { jp: '輝き', reading: 'かがやき', romaji: 'kagayaki', meaning: 'radiance / sparkle', example: '内なる輝き (Inner radiance)', tag: 'Sailor' },
    { jp: '筋力', reading: 'きんりょく', romaji: 'kinryoku', meaning: 'muscular strength', example: '静かな筋力 (Quiet, lean strength)', tag: 'Str' },
    { jp: '習慣', reading: 'しゅうかん', romaji: 'shūkan', meaning: 'habit / routine', example: '良い習慣が未来を作る (Good habits build your future)', tag: 'Stam' },
    { jp: '余裕', reading: 'よゆう', romaji: 'yoyū', meaning: 'poise / composure / ease', example: '余裕の笑顔 (An effortless, composed smile)', tag: 'JJK' },
    { jp: '月光', reading: 'げっこう', romaji: 'gekkō', meaning: 'moonlight', example: '月光パワーで充電 (Recharge with moonlight power)', tag: 'Sailor' },
    { jp: '進化', reading: 'しんか', romaji: 'shinka', meaning: 'evolution / level-up', example: '毎日少しずつ進化 (Evolve a little every day)', tag: 'Rank' },
    { jp: '自炊', reading: 'じすい', romaji: 'jisui', meaning: 'cooking for oneself', example: '自炊でマクロ管理 (Own your macros by cooking)', tag: 'Fuel' }
  ];

  /* ===================== MENTOR QUIPS (GOJO × SAILOR MOON) ===================== */
  const MENTOR_QUIPS = [
    '“Relax, you’re already the strongest in this apartment. Let’s just make the silhouette match.”',
    '“In the name of Midnight Indigo & Six Eyes—hydrate, hit your protein, and glide through today.”',
    '“Low energy today? Trim a set, keep your streak sparkling, and still look effortlessly lethal.”',
    '“Zero dumbbells, zero excuses, infinite poise. Watch how clean these standing lines get.”',
    '“Every gram tracked and every relevé held is another crit hit on this week’s curse.”',
    '“Don’t rush the tempo—true Special Grade energy makes slow pauses look effortless.”'
  ];

  /* ===================== DEFAULT REWARD SHOP ===================== */
  const DEFAULT_REWARDS = [
    { id: 'rew_matcha', name: 'Iced Matcha / Specialty Latte Run', cost: 350, icon: '🍵', note: 'Guilt-free cafe treat on your walk.' },
    { id: 'rew_anime', name: '2-Episode Anime Binge Pass', cost: 250, icon: '✨', note: 'Zero-guilt cozy watch session.' },
    { id: 'rew_boba', name: 'Boba or Artisanal Bakery Treat', cost: 450, icon: '🧋', note: 'Savor every sip—earned with Yen.' },
    { id: 'rew_skincare', name: 'Celestial Spa & Sheet Mask Night', cost: 500, icon: '🌙', note: 'Full glow-up recovery ritual.' },
    { id: 'rew_new_gear', name: 'Cute Loungewear / Beauty Splurge ($20)', cost: 1200, icon: '💎', note: 'Real-life upgrade unlocked by consistency.' }
  ];

  /* ===================== STARTER MEAL PRESETS ===================== */
  const DEFAULT_MEAL_PRESETS = [
    {
      preset_id: 'pre_yogurt_bowl',
      name: 'Starlight Greek Yogurt & Berry Bowl',
      total_weight_g: 310,
      calories: 315,
      protein: 28,
      carbs: 36,
      fat: 6,
      fiber: 6,
      ingredients_json: JSON.stringify([
        { raw: '200g nonfat greek yogurt', name: 'greek yogurt (nonfat)', grams: 200, calories: 118, protein: 20, carbs: 7.2, fat: 0.8, fiber: 0 },
        { raw: '80g mixed berries', name: 'berries', grams: 80, calories: 42, protein: 0.7, carbs: 10.4, fat: 0.3, fiber: 3.5 },
        { raw: '20g protein granola', name: 'granola', grams: 20, calories: 92, protein: 4.5, carbs: 12, fat: 3.2, fiber: 1.5 },
        { raw: '10g chia seeds', name: 'chia seeds', grams: 10, calories: 49, protein: 1.7, carbs: 4.2, fat: 3.1, fiber: 3.4 }
      ])
    },
    {
      preset_id: 'pre_miso_tofu_bowl',
      name: 'Special Grade Tofu, Egg & Rice Bowl',
      total_weight_g: 430,
      calories: 495,
      protein: 36,
      carbs: 48,
      fat: 16,
      fiber: 7,
      ingredients_json: JSON.stringify([
        { raw: '150g firm tofu', name: 'tofu (firm)', grams: 150, calories: 144, protein: 16.5, carbs: 3.5, fat: 8.1, fiber: 1.5 },
        { raw: '2 eggs', name: 'egg', grams: 100, calories: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fiber: 0 },
        { raw: '150g cooked white rice', name: 'cooked rice', grams: 150, calories: 195, protein: 4.1, carbs: 42.3, fat: 0.4, fiber: 0.6 },
        { raw: '30g edamame', name: 'edamame', grams: 30, calories: 36, protein: 3.6, carbs: 2.7, fat: 1.5, fiber: 1.6 }
      ])
    },
    {
      preset_id: 'pre_matcha_shake',
      name: 'Limitless Iced Matcha Protein Shake',
      total_weight_g: 340,
      calories: 210,
      protein: 29,
      carbs: 11,
      fat: 4.5,
      fiber: 2,
      ingredients_json: JSON.stringify([
        { raw: '1 scoop whey protein', name: 'protein powder', grams: 32, calories: 125, protein: 25, carbs: 3, fat: 1.5, fiber: 0.5 },
        { raw: '300ml unsweetened soy milk', name: 'soy milk', grams: 300, calories: 80, protein: 7, carbs: 4, fat: 4, fiber: 1.5 },
        { raw: '4g matcha powder', name: 'matcha', grams: 4, calories: 12, protein: 1, carbs: 1.5, fat: 0.2, fiber: 1.2 }
      ])
    }
  ];

  /* ===================== OFFLINE FOODS DATABASE (per 100g) =====================
     Used by the Offline Recipe & Portion Importer.
     Each entry: { keys: [...], name, cal, p, c, f, fi, unitGrams?: { piece, cup, tbsp, tsp, scoop, slice } }
  */
  const FOODS_DB = [
    // Proteins
    { keys: ['chicken breast', 'chicken', 'poultry'], name: 'Chicken Breast (cooked/lean)', cal: 165, p: 31, c: 0, f: 3.6, fi: 0, unitGrams: { piece: 150, breast: 170, cup: 140 } },
    { keys: ['chicken thigh'], name: 'Chicken Thigh (boneless)', cal: 209, p: 26, c: 0, f: 10.9, fi: 0, unitGrams: { piece: 115 } },
    { keys: ['turkey breast', 'ground turkey', 'turkey'], name: 'Lean Turkey', cal: 148, p: 29, c: 0, f: 3.2, fi: 0, unitGrams: { cup: 140 } },
    { keys: ['ground beef', 'lean beef', 'beef', 'steak'], name: 'Lean Beef (90/10)', cal: 196, p: 26, c: 0, f: 10, fi: 0, unitGrams: { piece: 150 } },
    { keys: ['salmon', 'sake'], name: 'Salmon Fillet', cal: 208, p: 20, c: 0, f: 13, fi: 0, unitGrams: { fillet: 150, piece: 150 } },
    { keys: ['tuna', 'canned tuna'], name: 'Tuna (in water)', cal: 116, p: 25.5, c: 0, f: 0.8, fi: 0, unitGrams: { can: 140 } },
    { keys: ['shrimp', 'prawns'], name: 'Shrimp', cal: 99, p: 24, c: 0.2, f: 0.3, fi: 0, unitGrams: { piece: 12, cup: 145 } },
    { keys: ['cod', 'tilapia', 'white fish', 'fish'], name: 'White Fish Fillet', cal: 105, p: 23, c: 0, f: 1.2, fi: 0, unitGrams: { fillet: 140 } },
    { keys: ['egg white', 'egg whites'], name: 'Egg Whites', cal: 52, p: 10.9, c: 0.7, f: 0.2, fi: 0, unitGrams: { egg: 33, piece: 33, cup: 243, tbsp: 15 } },
    { keys: ['egg', 'eggs'], name: 'Whole Egg', cal: 143, p: 12.6, c: 0.7, f: 9.5, fi: 0, unitGrams: { egg: 50, piece: 50, large: 50 } },
    { keys: ['firm tofu', 'extra firm tofu', 'tofu'], name: 'Firm Tofu', cal: 96, p: 11, c: 2.3, f: 5.4, fi: 1.0, unitGrams: { block: 350, cup: 150, piece: 85 } },
    { keys: ['silken tofu'], name: 'Silken Tofu', cal: 55, p: 4.8, c: 2.9, f: 2.7, fi: 0.2, unitGrams: { block: 300, cup: 240 } },
    { keys: ['tempeh'], name: 'Tempeh', cal: 193, p: 20.3, c: 7.6, f: 10.8, fi: 5.5, unitGrams: { block: 225, cup: 166 } },
    { keys: ['edamame'], name: 'Edamame (shelled)', cal: 121, p: 11.9, c: 8.9, f: 5.2, fi: 5.2, unitGrams: { cup: 155 } },
    { keys: ['whey', 'protein powder', 'casein', 'plant protein', 'protein scoop'], name: 'Protein Powder', cal: 385, p: 78, c: 9, f: 4.5, fi: 1.5, unitGrams: { scoop: 32, tbsp: 10 } },
    { keys: ['greek yogurt', 'nonfat greek yogurt', 'skyr', 'yogurt'], name: 'Greek Yogurt (0–2%)', cal: 63, p: 10, c: 3.8, f: 0.7, fi: 0, unitGrams: { cup: 225, tbsp: 15 } },
    { keys: ['cottage cheese'], name: 'Low-Fat Cottage Cheese', cal: 82, p: 11.1, c: 4.3, f: 2.3, fi: 0, unitGrams: { cup: 225, tbsp: 15 } },
    { keys: ['cheddar', 'mozzarella', 'parmesan', 'cheese'], name: 'Cheese (avg)', cal: 330, p: 24, c: 2, f: 25, fi: 0, unitGrams: { slice: 28, cup: 113, tbsp: 8 } },
    { keys: ['feta'], name: 'Feta Cheese', cal: 264, p: 14.2, c: 4.1, f: 21.3, fi: 0, unitGrams: { cup: 150, tbsp: 10 } },

    // Milk & Alternatives
    { keys: ['soy milk', 'soymilk'], name: 'Unsweetened Soy Milk', cal: 33, p: 3.3, c: 1.6, f: 1.6, fi: 0.5, unitGrams: { cup: 240, ml: 1, tbsp: 15 } },
    { keys: ['almond milk'], name: 'Unsweetened Almond Milk', cal: 15, p: 0.6, c: 0.6, f: 1.2, fi: 0.4, unitGrams: { cup: 240, ml: 1, tbsp: 15 } },
    { keys: ['oat milk'], name: 'Oat Milk', cal: 48, p: 1.2, c: 6.7, f: 1.9, fi: 0.8, unitGrams: { cup: 240, ml: 1, tbsp: 15 } },
    { keys: ['skim milk', 'milk', 'whole milk', '2% milk'], name: 'Milk (2%)', cal: 50, p: 3.4, c: 4.8, f: 2.0, fi: 0, unitGrams: { cup: 244, ml: 1, tbsp: 15 } },

    // Grains, Carbs & Legumes
    { keys: ['cooked rice', 'white rice', 'jasmine rice', 'sushi rice', 'rice'], name: 'Cooked White Rice', cal: 130, p: 2.7, c: 28.2, f: 0.3, fi: 0.4, unitGrams: { cup: 158, bowl: 180 } },
    { keys: ['brown rice'], name: 'Cooked Brown Rice', cal: 112, p: 2.6, c: 23.5, f: 0.9, fi: 1.8, unitGrams: { cup: 195 } },
    { keys: ['quinoa'], name: 'Cooked Quinoa', cal: 120, p: 4.4, c: 21.3, f: 1.9, fi: 2.8, unitGrams: { cup: 185 } },
    { keys: ['oats', 'oatmeal', 'rolled oats'], name: 'Rolled Oats (dry)', cal: 379, p: 13.2, c: 67.7, f: 6.5, fi: 10.1, unitGrams: { cup: 80, tbsp: 6 } },
    { keys: ['udon', 'ramen', 'soba', 'noodles', 'pasta'], name: 'Cooked Noodles / Pasta', cal: 138, p: 4.8, c: 27.5, f: 0.8, fi: 1.6, unitGrams: { cup: 160, pack: 200 } },
    { keys: ['bread', 'sourdough', 'toast', 'whole wheat bread'], name: 'Whole Grain / Sourdough Bread', cal: 255, p: 9.5, c: 48, f: 3.2, fi: 4.5, unitGrams: { slice: 35, piece: 35 } },
    { keys: ['tortilla', 'wrap'], name: 'Tortilla Wrap', cal: 295, p: 8, c: 49, f: 7.5, fi: 4, unitGrams: { piece: 50, wrap: 50 } },
    { keys: ['sweet potato'], name: 'Sweet Potato', cal: 86, p: 1.6, c: 20.1, f: 0.1, fi: 3.0, unitGrams: { piece: 130, cup: 150 } },
    { keys: ['potato', 'potatoes'], name: 'Potato', cal: 77, p: 2.0, c: 17.5, f: 0.1, fi: 2.2, unitGrams: { piece: 150, cup: 150 } },
    { keys: ['black beans', 'kidney beans', 'chickpeas', 'garbanzo', 'lentils', 'beans'], name: 'Cooked Beans / Legumes', cal: 127, p: 8.7, c: 22.8, f: 0.5, fi: 7.6, unitGrams: { cup: 172, can: 250 } },
    { keys: ['granola'], name: 'Granola', cal: 460, p: 12, c: 60, f: 18, fi: 7.5, unitGrams: { cup: 110, tbsp: 10 } },
    { keys: ['flour', 'all purpose flour', 'oat flour'], name: 'Flour', cal: 364, p: 10.3, c: 76.3, f: 1.0, fi: 2.7, unitGrams: { cup: 120, tbsp: 8 } },

    // Vegetables
    { keys: ['broccoli'], name: 'Broccoli', cal: 34, p: 2.8, c: 6.6, f: 0.4, fi: 2.6, unitGrams: { cup: 91, head: 300 } },
    { keys: ['spinach', 'kale', 'arugula', 'lettuce', 'greens', 'bok choy'], name: 'Leafy Greens', cal: 23, p: 2.9, c: 3.6, f: 0.4, fi: 2.2, unitGrams: { cup: 30, handful: 30 } },
    { keys: ['carrot', 'carrots'], name: 'Carrots', cal: 41, p: 0.9, c: 9.6, f: 0.2, fi: 2.8, unitGrams: { piece: 61, cup: 128 } },
    { keys: ['bell pepper', 'pepper', 'peppers'], name: 'Bell Pepper', cal: 31, p: 1.0, c: 6.0, f: 0.3, fi: 2.1, unitGrams: { piece: 120, cup: 149 } },
    { keys: ['onion', 'scallion', 'green onion'], name: 'Onion', cal: 40, p: 1.1, c: 9.3, f: 0.1, fi: 1.7, unitGrams: { piece: 110, cup: 160, tbsp: 10 } },
    { keys: ['garlic'], name: 'Garlic', cal: 149, p: 6.4, c: 33.1, f: 0.5, fi: 2.1, unitGrams: { clove: 3, piece: 3, tsp: 3 } },
    { keys: ['tomato', 'tomatoes', 'cherry tomatoes'], name: 'Tomato', cal: 18, p: 0.9, c: 3.9, f: 0.2, fi: 1.2, unitGrams: { piece: 123, cup: 180 } },
    { keys: ['cucumber'], name: 'Cucumber', cal: 15, p: 0.7, c: 3.6, f: 0.1, fi: 0.5, unitGrams: { piece: 200, cup: 104 } },
    { keys: ['zucchini', 'courgette'], name: 'Zucchini', cal: 17, p: 1.2, c: 3.1, f: 0.3, fi: 1.0, unitGrams: { piece: 196, cup: 124 } },
    { keys: ['mushroom', 'mushrooms', 'shiitake'], name: 'Mushrooms', cal: 22, p: 3.1, c: 3.3, f: 0.3, fi: 1.0, unitGrams: { cup: 70, piece: 18 } },
    { keys: ['cauliflower', 'cabbage'], name: 'Cauliflower / Cabbage', cal: 25, p: 1.9, c: 5.0, f: 0.3, fi: 2.0, unitGrams: { cup: 100 } },
    { keys: ['asparagus', 'green beans', 'peas'], name: 'Green Veggies', cal: 31, p: 2.2, c: 6.0, f: 0.2, fi: 2.5, unitGrams: { cup: 125 } },
    { keys: ['corn'], name: 'Sweet Corn', cal: 86, p: 3.2, c: 19.0, f: 1.2, fi: 2.7, unitGrams: { cup: 154 } },

    // Fruits
    { keys: ['banana', 'bananas'], name: 'Banana', cal: 89, p: 1.1, c: 22.8, f: 0.3, fi: 2.6, unitGrams: { piece: 118, banana: 118, cup: 150 } },
    { keys: ['apple', 'apples'], name: 'Apple', cal: 52, p: 0.3, c: 13.8, f: 0.2, fi: 2.4, unitGrams: { piece: 182, cup: 125 } },
    { keys: ['strawberries', 'blueberries', 'raspberries', 'blackberries', 'berries', 'mixed berries'], name: 'Mixed Berries', cal: 50, p: 0.8, c: 12.0, f: 0.3, fi: 4.0, unitGrams: { cup: 145 } },
    { keys: ['mango', 'pineapple', 'peach', 'orange'], name: 'Fresh Fruit', cal: 55, p: 0.8, c: 13.5, f: 0.3, fi: 2.0, unitGrams: { piece: 150, cup: 165 } },

    // Fats, Nuts, Seeds & Pantry
    { keys: ['avocado'], name: 'Avocado', cal: 160, p: 2.0, c: 8.5, f: 14.7, fi: 6.7, unitGrams: { piece: 150, half: 75, cup: 150 } },
    { keys: ['olive oil', 'sesame oil', 'avocado oil', 'coconut oil', 'oil'], name: 'Cooking Oil', cal: 884, p: 0, c: 0, f: 100, fi: 0, unitGrams: { tbsp: 14, tsp: 4.5, ml: 0.92 } },
    { keys: ['butter', 'ghee'], name: 'Butter', cal: 717, p: 0.9, c: 0.1, f: 81.1, fi: 0, unitGrams: { tbsp: 14, tsp: 4.7 } },
    { keys: ['peanut butter', 'almond butter', 'tahini'], name: 'Nut / Seed Butter', cal: 595, p: 22, c: 20, f: 50, fi: 7.5, unitGrams: { tbsp: 16, tsp: 5.3 } },
    { keys: ['almonds', 'walnuts', 'cashews', 'peanuts', 'nuts'], name: 'Mixed Nuts', cal: 600, p: 20, c: 20, f: 52, fi: 9, unitGrams: { cup: 140, tbsp: 10, handful: 28 } },
    { keys: ['chia', 'chia seeds', 'flax', 'hemp seeds', 'sesame seeds'], name: 'Chia / Seeds', cal: 490, p: 17, c: 42, f: 31, fi: 34, unitGrams: { tbsp: 12, tsp: 4 } },

    // Sauces, Condiments & Japanese Pantry
    { keys: ['miso', 'miso paste'], name: 'Miso Paste', cal: 199, p: 11.7, c: 26.5, f: 6.0, fi: 5.4, unitGrams: { tbsp: 17, tsp: 5.7 } },
    { keys: ['soy sauce', 'tamari', 'shoyu'], name: 'Soy Sauce', cal: 53, p: 8.1, c: 4.9, f: 0.6, fi: 0.8, unitGrams: { tbsp: 16, tsp: 5.3, ml: 1 } },
    { keys: ['mirin', 'teriyaki'], name: 'Mirin / Teriyaki Sauce', cal: 190, p: 1, c: 42, f: 0, fi: 0, unitGrams: { tbsp: 18, tsp: 6 } },
    { keys: ['honey', 'maple syrup', 'syrup', 'sugar'], name: 'Honey / Maple Syrup', cal: 304, p: 0.3, c: 82.4, f: 0, fi: 0.2, unitGrams: { tbsp: 21, tsp: 7 } },
    { keys: ['matcha', 'cocoa', 'cacao'], name: 'Matcha / Cacao Powder', cal: 290, p: 24, c: 38, f: 6, fi: 30, unitGrams: { tbsp: 6, tsp: 2 } },
    { keys: ['mayo', 'mayonnaise', 'kewpie'], name: 'Mayonnaise', cal: 680, p: 1, c: 1, f: 75, fi: 0, unitGrams: { tbsp: 14, tsp: 4.7 } },
    { keys: ['salsa', 'tomato sauce', 'marinara'], name: 'Tomato / Salsa Sauce', cal: 45, p: 1.5, c: 8.5, f: 0.8, fi: 1.8, unitGrams: { cup: 245, tbsp: 16 } },
    { keys: ['broth', 'dashi', 'stock', 'water'], name: 'Broth / Dashi', cal: 8, p: 1.0, c: 0.6, f: 0.1, fi: 0, unitGrams: { cup: 240, ml: 1, tbsp: 15 } }
  ];

  global.LIMITLESS_DATA = {
    WORKOUT_DAYS,
    WORKOUT_TEMPLATES,
    WEEKLY_BOSSES,
    JP_VOCAB_DECK,
    MENTOR_QUIPS,
    DEFAULT_REWARDS,
    DEFAULT_MEAL_PRESETS,
    FOODS_DB
  };
})(window);
