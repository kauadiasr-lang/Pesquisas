#!/bin/sh
# Roda todos os testes de física/simulação. Uso: sh tests/run-all.sh
cd "$(dirname "$0")/.." || exit 1
rc=0
for t in mounts ascent legs radial physics tipover fuel chute hull luna save node nix reentry dv autostage rcs dock dock2 dock3 rendezvous sastarget rtg eos eostrip drift fuzz ignite feasible ascent2 heavy steps ring window truss comms station relay dock4 spawn debris alien sas det variants fairing twr es2017 radial2 solar collide rcsfam rover terrain nodepred rovsig stagecol rcsoff settle signal blueprint hard commsreq tools daynight heatexp timestep touchdown orbitjitter liftoff warpfine tidal breakup idlesolar footing roverhull soicont dwarn mech diag missions aerocons parts edge shapecontact railwarp legbutton loose dome skills; do
  if node tests/$t.js >/tmp/of_$t.log 2>&1; then echo "OK   $t"; else echo "FAIL $t"; grep -E "FAIL|Error" /tmp/of_$t.log | head -3; rc=1; fi
done
exit $rc
