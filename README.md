# BMW Service Control

MGU / iDrive 7 application for BMW G05.

## Planned functions

- Kühlerjalousie: open / close radiator grille shutters.
- Wipers: move to service position / return to normal position.

## Safety status

The initial build is an interface and integration scaffold only. It does **not** send vehicle commands. The BDC diagnostic routines, preconditions, response validation, and safe return behaviour must be identified and verified for the target vehicle before actuator controls are enabled.

Target vehicle: BMW X5 G05 45e, model year 2021, MGU ID7.

The app is designed as a separate MGU package and must not modify `waze-on-cluster`, PANEL routing, or existing cluster-render services.


## Findings — vehicle architecture

- The G05 active radiator flaps are not BDC actuators. BMW technical information describes the upper and lower flap drives on a LIN bus connected to the DME/DDE; the upper drive relays LIN communication to the lower drive. The DME calculates cooling demand using several temperature and vehicle-state inputs. A direct BDC command is therefore the wrong integration assumption.
- The upper and lower flap drives are distinct actuators. A future app action must identify the exact fitted hardware and use a supported DME diagnostic/service routine, with response and fault checks.
- The G05 wiper fold-out/service position is documented as a vehicle-side stalk procedure. It should initially be presented as guided instructions rather than an invented BDC command.

## Current implementation boundary

No actuator command is implemented. Before enabling remote shutter control, identify the DME diagnostic routine and its preconditions for the exact 2021 X5 45e software/I-level. Before implementing remote wiper movement, establish whether a supported diagnostic routine exists for this G05 BDC/wiper-motor configuration.


## App v0.1.1

The MGU screen now provides guided service-position and return instructions for the G05 wipers. This uses the documented vehicle-side stalk procedure and does not transmit a command to the wiper motor.

The radiator-shutter tile remains blocked. BMW's documented ISTA test plan `ABL-DIT-AT1214_BX8_KJ` is a diagnostic functional test plan, not proof of a supported remote open/close command. The DME/LIN actuator routine must be identified for the exact vehicle before implementing remote control.

Wiper safety: do not switch the vehicle on while the wipers are folded away; fold them back onto the windshield first. Defrost frozen blades before operating the system.


## Vehicle-specific DME identification already available

Previously supplied SVT data for the target G05 45e identifies:
- DME base variant: `DME_BAC2`
- HWEL: `00003DDE` v`003.019.022`
- BTLD: `00006198` v`001.045.001`
- SWFL: `00005D55` v`080.100.006`
- SWFK: `00006253` v`080.100.002`
- CAFD: `00002742` v`001.005.110`

This identifies the DME software family to target during further analysis, but does not reveal the private diagnostic routine ID or establish that a remotely callable shutter command exists. A previously discussed SWFL `00005D55` v`070.130.005` was explicitly identified as belonging to a different G05 45e and must not be used as the target vehicle's software.

BMW service information names `ABL-DIT-AT1214_BX8_KJ` as the ISTA functional test plan for the radiator blind system. It is a workshop diagnostic test plan; it is not evidence of a stable public UDS routine suitable for an MGU app.
