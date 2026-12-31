# BMW Service Control

MGU / iDrive 7 application for BMW G05.

## Planned functions

- Radiator shutters: live DME identification and read-only feedback over the MGU's TASU diagnostic gateway; actuator control is not enabled yet.
- Wipers: guided G05 service-position / return procedure using the vehicle's wiper stalk (not remote motor control).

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

The current app performs real read-only UDS diagnostics through the MGU's TASU gateway (`22 F1 50`, `22 63 0C`, `22 65 0C`). It does **not** send actuator commands. The app is a separate MGU package and does not modify `waze-on-cluster`, PANEL routing, or existing cluster-render services.


## DME shutter diagnostic mapping — v0.1.2

Target ECU identification supplied from the vehicle SVT:

| Field | Target value |
|---|---|
| Base variant | `DME_BAC2` |
| Physical diagnostic address | `0x12` (decimal 18) |
| HWEL | `00003DDE` v`003.019.022` |
| BTLD | `00006198` v`001.045.001` |
| SWFL | `00005D55` v`080.100.006` |
| SWFK | `00006253` v`080.100.002` |
| CAFD | `00002742` v`001.005.110` |

The supplied ECU XML confirms UDS/ISO 14229 support, but does not identify the EDIABAS SGBD used by ISTA for this ECU. The base variant `DME_BAC2` must not be treated as interchangeable with `DME8FF_R`.

The inspected `DME8FF_R` PRG contains these diagnostic function definitions:

| Function | Identifier | Definition |
|---|---:|---|
| `AKKS_1` | `0x6013` | Active cooling flap 1, setpoint 0–100% |
| `AKKS_2` | `0x6014` | Active cooling flap 2, setpoint 0–100% |
| `VARIABLE_AKKS` | `0x610C` | Variable flap position; `SW_POSITION_LUFTKLAPPE`, 0–100%; 0 = closed, 100 = open |
| `SYSTEMCHECK_AKKS_1` | `0xF109` | System check for active cooling flap 1 |
| `SYSTEMCHECK_AKKS_2` | `0xF10A` | System check for active cooling flap 2 |
| `SYSTEMCHECK_GLF` | `0xF0D5` | Controlled air duct system check |

ISTA ABL `ABL_DIT_AT1214_BX8_KJ2` calls `STEUERN_IO` for `DME8FF_R` with `VARIABLE_AKKS; STA`, and calls `STEUERN_ROUTINE` for `SYSTEMCHECK_GLF`. This corroborates the diagnostic function path in that SGBD, not its compatibility with the target `DME_BAC2`.


### ABL parameter-tree clarification (DLL re-inspection)

The embedded EDIABAS parameter tree in both supplied ABL DLLs explicitly labels `STEUERN_IO` as UDS service `$2F InputOutputControlByIdentifier`.

It defines `STEUERPARAMETER` as:
- `RCTECU`: returnControlToECU
- `RTD`: resetToDefault
- `FCS`: freezeCurrentState
- `STA`: shortTermAdjustment

The same generic parameter tree contains `SW_TV_GLF`, documented as the component control flag for **Gesteuerte Luftführung Klappe 1** (1 = activate control, 0 = deactivate/default). This field is shown in the GLF parameter node, whose default `STATUS` is `GLF`. It must not be assumed to be a required argument for `VARIABLE_AKKS`.

The ABL's DME8FF_R call path previously extracted from its IL uses `STEUERN_IO` with `VARIABLE_AKKS; STA`. The embedded parameter tree separately contains a virtual-variant call configured with `STATUS=VARIABLE_AKKS` and `STEUERPARAMETER=RCTECU`, consistent with a return-control path. This indicates the ABL distinguishes temporary adjustment from returning control to the ECU.

What this establishes:
- `STA` is the IO-control mode selected for the variable-AKKS adjustment path.
- `RCTECU` is an explicit return-control mode in the ABL parameterization.
- `SW_TV_GLF` belongs to the GLF control parameterization and is not evidence of an AKKS activation byte.
- The ABL XML still does not expose a raw request payload, the actual IO-control identifier bytes, or the exact serialization of `SW_POSITION_LUFTKLAPPE`.

No UDS payload should be synthesized from these labels. Exact encoding must be obtained from the DME8FF_R SGBD/job implementation or an ISTA diagnostic trace, then independently matched to the target `DME_BAC2` software.


### DME8FF_R PRG job schema — confirmed

The `STEUERN_IO` job metadata in `dme8ff_r.prg` defines:
- `ARGUMENT_SPALTE`: select SG function columns `ARG`, `ID`, or `LABEL`.
- `STATUS`: select a function in `SG_FUNKTIONEN` and resolve its argument/result-table mapping.
- `STEUERPARAMETER`: optional IO-control mode: `RCTECU`, `RTD`, `FCS`, or `STA`. If omitted, no InputOutputControlParameter is included in the request.
- `WERT`: value(s) defined by the selected function's `ARG_TABELLE`.

For `VARIABLE_AKKS`, the SG function table entry is identifier `0x610C`, service `0x2F`, and argument-table reference `ARG_0x610C_D`. That argument table defines `SW_POSITION_LUFTKLAPPE` as a high unsigned integer, 0.0–100.0 percent, with 0 = closed and 100 = open.

**Protocol interpretation:** the PRG exposes `0x610C` in the `ID` column of the `SG_FUNKTIONEN` row selected for service `0x2F`. Since `STEUERN_IO` is explicitly the UDS `InputOutputControlByIdentifier` job, this strongly indicates that `0x610C` is the IO-control identifier field for `VARIABLE_AKKS` (wire-order bytes would be `61 0C`). It is not a standalone UDS service or a RoutineControl identifier. The remaining unknowns are the exact `controlOptionRecord` value selected for `STA`, the encoded width/scaling/byte order of `SW_POSITION_LUFTKLAPPE`, and the complete request framing as produced by EDIABAS. Treat the identifier mapping as a strong PRG-based interpretation, not a verified on-vehicle trace.

The job schema confirms the abstraction level at which EDIABAS accepts the request: select `STATUS=VARIABLE_AKKS`, select `STEUERPARAMETER=STA` for temporary adjustment, and provide `WERT` according to `ARG_0x610C_D`. It does **not** by itself prove that the target `DME_BAC2` accepts this SGBD mapping or reveal the transport-layer encoding.

The ABL's separate `RCTECU` mode is the documented return-control option. This is stronger evidence for a proper ECU hand-back path than simply sending a guessed zero value. No direct MGU actuator command is enabled until SGBD compatibility and target-specific request/response behavior are verified.


### ISO 14229 control-option byte mapping

The named `STEUERPARAMETER` values in the PRG map to the standardized UDS InputOutputControlParameter byte values:

| ABL / PRG label | Standard byte |
|---|---:|
| `RCTECU` | `0x00` |
| `RTD` | `0x01` |
| `FCS` | `0x02` |
| `STA` | `0x03` |

For `VARIABLE_AKKS`, the PRG identifies service `0x2F`, function identifier `0x610C`, and the ABL selects `STA`. This strongly supports an IO-control request using identifier bytes `61 0C` and control-option byte `03`, followed by the encoded `SW_POSITION_LUFTKLAPPE` control state. For return-to-ECU, the corresponding control-option byte is `00`, with no control-state bytes for the standard RCTECU form.

This is a protocol-field mapping, **not an instruction to transmit a request**. The DME-specific control-state format is still unresolved: the PRG says unsigned integer and 0–100%, but does not state whether the wire value is one byte, two bytes, scaled, or otherwise encoded. The exact request must be confirmed from the DME8FF_R implementation or an ISTA trace and then matched to DME_BAC2 / SWFL 080.100.006.


### DME8FF_R control-state encoding — PRG table interpretation

The SGBD Generator guide defines `unsigned int` as a 2-byte (16-bit) value and defines `L/H=high` as high byte first, then low byte. In `ARG_0x610C_D`, `SW_POSITION_LUFTKLAPPE` is `high / unsigned int`, unit `%`, range 0–100, with no MUL/DIV/ADD conversion. Therefore the PRG-described control state is a direct unsigned 16-bit big-endian percentage:
- 0% = `00 00`
- 50% = `00 32`
- 100% = `00 64`

Combining the PRG `SG_FUNKTIONEN` row (`VARIABLE_AKKS`, ID `0x610C`, service `0x2F`), the ABL's explicit `STA` selection, and the standard UDS IO-control option mapping yields this **candidate field layout** for a 100% request:
`2F 61 0C 03 00 64`
This is not a verified on-vehicle trace. The exact payload still needs confirmation against the ECU's actual SGBD and a captured ISTA request/response; it must not be sent to the target DME based only on this research.

### Important ABL finding: no explicit setpoint in the test-plan call

The IL string sequence in both supplied ABL DLLs contains the DME8FF_R call arguments `ARG;VARIABLE_AKKS;STA;` and does **not** include the fourth `WERT` argument. The same PRG's `ARG_0x610C_D` defines `SW_POSITION_LUFTKLAPPE` as the control value. The generic BMW SGBD Generator guide describes `WERT` as the value transferred for IO control when the function has a parameter table. Consequently, this ABL call proves that the test plan selects the `VARIABLE_AKKS` IO-control function and `STA`, but it does not demonstrate a requested flap position or prove that a valid position-setting request is actually transmitted by that call. Do not treat the ABL call alone as a tested open/close sequence.

### Candidate DME8FF_R readback signals

The PRG also contains service-`0x22` entries:
- `ASW_VARIABLE_AKKS`, ID `0x630C`, result `STAT_ASW_VARIABLE_AKKS_WERT`, unit `%`: described as the tester's control value for variable air guidance.
- `ASG_VARIABLE_AKKS`, ID `0x650C`, result `STAT_ASG_VARIABLE_AKKS_WERT`: described as the output actuating variable for variable air guidance.

These are candidate DME diagnostic feedback values, not verified physical flap-angle measurements. Their availability and interpretation on the target `DME_BAC2` remain unconfirmed.

Reference for the standard EDIABAS UDS jobs, data types, byte order, and `STEUERN_IO` arguments: https://www.scribd.com/document/447579306/Anleitung-STATUS-STEUERN-UDS

### Explicit implementation boundary

- v0.1.6 adds live read-only DME discovery (`22 F1 50`) and attempts to read candidate feedback DIDs `0x630C` and `0x650C` from DME address `0x12`.
- The app sends only the read-only UDS services needed for discovery and data reads; it does not send UDS `0x2F`, `0x31`, or actuator commands.
- Do not infer the raw `0x2F` payload, IO control identifier, control option, control state encoding, or security sequence from the PRG function IDs alone.
- Do not map `AKKS_1` / `AKKS_2` to upper/lower physical flaps until independently verified.
- Do not run `SYSTEMCHECK` routines or actuator control on the vehicle until ISTA's actual SGBD/variant for this ECU and the exact diagnostic request/response sequence have been confirmed against the target SWFL.
- The MGU UI displays the vehicle-reported SGBD index and live candidate feedback values. Shutter actuation remains disabled until that SGBD and its control mapping are matched to `DME_BAC2` / SWFL `00005D55` v`080.100.006`.

Required evidence to enable actuation: ISTA ECU identification showing the actual diagnostic SGBD/variant for this DME, plus the corresponding supported diagnostic parameter mapping and preconditions for the target software.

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

## App v0.1.6

The MGU screen performs live read-only DME discovery and reads the candidate shutter feedback identifiers. The app logs the DME SGBD index and both responses. A DID may be unsupported on the target software; this is reported rather than interpreted as a flap position.

The radiator-shutter tile does not move the flaps yet. Remote actuator control remains blocked until the vehicle's reported SGBD and exact target software support are confirmed.

Wiper safety: do not switch the vehicle on while the wipers are folded away; fold them back onto the windshield first. Defrost frozen blades before operating the system.

## References

- BMW SIB 51 12 19 (2024): https://static.nhtsa.gov/odi/tsbs/2024/MC-11005449-0001.pdf
- BMW active-air-flap diagnostic procedure (2020): https://static.nhtsa.gov/odi/tsbs/2020/MC-10177627-9999.pdf
