# BMW Service Control

MGU / iDrive 7 application for BMW G05.

## Planned functions

- Kühlerjalousie: open / close radiator grille shutters.
- Wipers: move to service position / return to normal position.

## Target vehicle and software

- Vehicle: BMW X5 G05 45e, model year 2021, US specification.
- Current I-Step: `S18A-24-03-525`.
- ISTA version used for diagnostics: `24-03-535` (separate from the vehicle I-Step).
- MGU: iDrive 7.

Previously supplied target-vehicle SVT data:
- DME base variant: `DME_BAC2`
- HWEL: `00003DDE` v`003.019.022`
- BTLD: `00006198` v`001.045.001`
- SWFL: `00005D55` v`080.100.006`
- SWFK: `00006253` v`080.100.002`
- CAFD: `00002742` v`001.005.110`

A previously discussed SWFL `00005D55` v`070.130.005` belongs to a different G05 45e and must not be used as the target vehicle's software.

## Safety and integration boundary

The current app is an interface and guided-procedure scaffold. It does **not** send vehicle commands. The app is designed as a separate MGU package and must not modify `waze-on-cluster`, PANEL routing, or existing cluster-render services.

## Findings — radiator shutters

- The G05 active radiator flaps are not BDC actuators. The upper and lower flap drives are controlled by the DME over LIN; the upper drive relays LIN communication to the lower drive.
- The upper and lower flap drives are distinct actuators. Cooling demand is calculated by the DME using engine/cooling and vehicle-state inputs.
- BMW service information identifies the ISTA system test plan `Radiator Blind (ABL-DIT-AT1214_BX8_KJ)` for the active air flaps. BMW SIB 51 12 19 lists it as a functional diagnostic test for G05.
- The 2024 bulletin cites `S18A-19-03-530` or higher in its applicable diagnostic guidance. The target vehicle's current I-Step `S18A-24-03-525` is newer than that stated minimum.
- The existence of this ISTA test plan does **not** disclose its internal DME request sequence, a stable UDS Routine ID, security-access requirements, or a supported remote open/close interface. No such ID or command has been verified for DME_BAC2 / SWFL `00005D55` v`080.100.006`.

Next technical step: inspect the actual ISTA test-plan implementation available in the user's ISTA 24-03-535 data, then correlate each DME diagnostic request and response with the target DME software. Do not send guessed UDS routines from MGU.

## Findings — wipers

- The G05 wiper fold-out/service position is documented as a vehicle-side stalk procedure.
- The current app presents guided instructions rather than inventing a BDC or wiper-motor command.
- Before implementing remote wiper movement, establish whether a supported diagnostic routine exists for this exact G05 BDC/wiper-motor configuration.

## App v0.1.1

The MGU screen provides guided service-position and return instructions for the G05 wipers. It does not transmit a command to the wiper motor.

The radiator-shutter tile remains blocked pending verification of the DME diagnostic sequence and its preconditions.

Wiper safety: do not switch the vehicle on while the wipers are folded away; fold them back onto the windshield first. Defrost frozen blades before operating the system.

## References

- BMW SIB 51 12 19 (2024): https://static.nhtsa.gov/odi/tsbs/2024/MC-11005449-0001.pdf
- BMW active-air-flap diagnostic procedure (2020): https://static.nhtsa.gov/odi/tsbs/2020/MC-10177627-9999.pdf
