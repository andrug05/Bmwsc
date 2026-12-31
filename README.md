# BMW Service Control

MGU / iDrive 7 application for BMW G05.

## Planned functions

- Kühlerjalousie: open / close radiator grille shutters.
- Wipers: move to service position / return to normal position.

## Safety status

The initial build is an interface and integration scaffold only. It does **not** send vehicle commands. The BDC diagnostic routines, preconditions, response validation, and safe return behaviour must be identified and verified for the target vehicle before actuator controls are enabled.

Target vehicle: BMW X5 G05 45e, model year 2021, MGU ID7.

The app is designed as a separate MGU package and must not modify `waze-on-cluster`, PANEL routing, or existing cluster-render services.
