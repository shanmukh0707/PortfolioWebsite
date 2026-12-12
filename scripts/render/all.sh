#!/bin/bash
# Renders the studio shots into scripts/render/.out/final, then `node scripts/render/encode.mjs` denoises them and
# writes the web versions to public/studio/. Sources are never enlarged during encoding.
set -e
cd "$(dirname "$0")/../.."
OUT=scripts/render/.out/final
R="node scripts/render/render.mjs"
S=${SAMPLES:-128}
WIDE_SHOTS=${WIDE-experience,panelAvailable,panelSpecs,contact}
SQUARE_SHOTS=${SQUARE-stepAppsec,stepThreat}
TALL_SHOTS=${TALL-projHush,projAlivio,projSpatial,projSaathi,projPortfolio}
if [ -n "$WIDE_SHOTS" ]; then $R "$WIDE_SHOTS" ${WIDE_W:-1600} ${WIDE_H:-900} $S $OUT; fi
if [ -n "$SQUARE_SHOTS" ]; then $R "$SQUARE_SHOTS" ${SQ:-1600} ${SQ:-1600} $S $OUT; fi
if [ -n "$TALL_SHOTS" ]; then $R "$TALL_SHOTS" ${TALL_W:-1600} ${TALL_H:-2000} $S $OUT; fi
if [ "${FILM:-0}" = "1" ]; then
  $R hero ${FILM_W:-1600} ${FILM_H:-900} ${FILM_SAMPLES:-256} $OUT 41 0.6,1.6
  $R heroMobile ${FILMM_W:-720} ${FILMM_H:-1280} ${FILM_SAMPLES:-256} $OUT 41
fi
echo ALL DONE
