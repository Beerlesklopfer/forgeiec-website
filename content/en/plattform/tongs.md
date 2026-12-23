---
title: "Tongs"
description: "Fieldbus bridges — Modbus TCP/RTU, LoRaWAN, EtherCAT, PROFIBUS, EtherNet/IP as independent processes"
weight: 6
---

## The Tongs

The tongs reach into the fire and pull out the glowing workpiece.
**Tongs** are the fieldbus bridges of the ForgeIEC platform — they reach
into the industrial periphery and bring process data safely to the
PLC core.

---

## Supported Protocols

<div class="table-nowrap-code">

| Protocol | Bridge | Medium | Status |
|----------|--------|--------|--------|
| **Modbus TCP** | `tongs-modbustcp` | Ethernet | {{< status "use" "available" >}} |
| **Modbus RTU** | `tongs-modbusrtu` | RS-485 (serial) | {{< status "use" "available" >}} |
| **LoRaWAN** | `tongs-lorawan` | Wireless (sensors for agriculture and wide-area plants) | {{< status "wip" "in progress (focus)" >}} |
| **EtherCAT** | `tongs-ethercat` | Ethernet (real-time) | {{< status "wip" "skeleton, in progress" >}} |
| **PROFIBUS DP** | `tongs-profibus` | Serial (fieldbus) | {{< status "wip" "skeleton, in progress" >}} |
| **EtherNet/IP** | `tongs-ethernetip` | Ethernet | {{< status "wip" "skeleton, in progress" >}} |

</div>

<!-- ENTWURF: According to audit W-14 the forgeiec-anvil-server package ships no tongs-modbusrtu; the owner calls Modbus RTU available. Check delivery. -->

---

## Architecture: One Process per Segment

Each bridge runs as an independent process. The Anvil server (anvild) starts, monitors,
and restarts bridges automatically. A bridge crash affects neither the
PLC core nor other bridges.

<div class="figure-breakout">
{{< figure-svg name="system-overview" caption="Processes and connections. Grey arrows: data. Coloured line: the Tongs-Bus, modelled on I²C, over which anvild configures the Tongs and the devices attached to them (addresses are examples). Every Tongs is attached to both buses." >}}
Top left, ForgeIEC Studio on the workstation. It is connected over gRPC to the Anvil server (anvild) on the controller. anvild starts the PLC cycle forgeiec_plc as a process of its own. Both are attached to the Anvil bus (shared memory), which carries process data, status and diagnosis. In the same memory runs the Tongs-Bus, the control plane. It is drawn and built on the model of I²C: one shared line to which the master anvild (address 0x01) and all Tongs (from 0x20) are attached, each with an address of its own. Electrically it is not I²C. Below, one Tongs process per bus segment (Modbus TCP/RTU, LoRaWAN in progress, others) and Hearth, the operator interface, as a preview. Every Tongs is attached to both buses: over the Anvil bus it exchanges process data and reports status and diagnosis, over the Tongs-Bus it receives its address, heartbeat, parameters and commands. Hearth reads from the Anvil bus. The Tongs talk to the field devices; Hearth delivers screens to a browser on a panel or tablet. On the right, the remote access Rivet (in development): a gateway in the controller's LAN builds only outgoing connections to a central server, through which a phone with the WireGuard app reaches the released controller.
{{< /figure-svg >}}
</div>

anvild starts one process for every enabled segment in `config.toml`:

```mermaid
flowchart LR
  accTitle: Processes under anvild
  accDescr: anvild starts one bridge per segment. tongs-modbustcp twice for mb1 and mb2, tongs-ethercat for ec1, tongs-profibus for pb1
  A["anvild<br/>starts and supervises<br/>one bridge per segment"]
  M1["tongs-modbustcp<br/>--config config.toml<br/>--segment mb1"]
  M2["tongs-modbustcp<br/>--config config.toml<br/>--segment mb2"]
  E1["tongs-ethercat<br/>--config config.toml<br/>--segment ec1"]
  P1["tongs-profibus<br/>--config config.toml<br/>--segment pb1"]
  A --> M1
  A --> M2
  A --> E1
  A --> P1
```

Every bridge is attached to two buses in shared memory: the Anvil bus carries
the process values, the Tongs-Bus configures the Tongs and the devices attached
to them. [Why two buses?](/en/architecture/#two-buses)

---

## The Tongs-Bus: the Control Plane

**Status:** {{< status "wip" "being implemented now" >}}

The Tongs-Bus configures the Tongs and the devices attached to them. It is modelled
on I²C: one master (anvild), addressed participants, an alert response. It runs
in the shared memory of the controller, not over a cable.

| The Tongs-Bus carries | It never carries |
|-----------------------|------------------|
| Addresses and heartbeat | Process values: they travel on topics of their own |
| Parameters and commands | Fieldbus telegrams |
| Status, events, diagnosis | Data between two machines |

**Only the master writes.** A changed parameter lands in a draft first and
takes effect only after a check.

**If the master fails,** every Tongs on the bus ends: without a heartbeat
(default 3 seconds) it stops writing old values to the field. The field devices
go to their safe state through their own supervision, which has to be set up in
the device. If a single bridge crashes, the others keep running.

{{< callout type="note" title="As of 23 December 2026" >}}
Published are the protocol, the connection for a Tongs and the parameter model.
The master in anvild and the display in the Studio are written and tested and
are being integrated now. We are moving the existing bridges (Modbus, EtherCAT,
PROFIBUS, EtherNet/IP) to the bus; the heartbeat rule applies to a bridge as
soon as it has been moved. The bus is not in a published release yet. Authentication and encryption on the bus are specified, not built. The
Tongs-Bus is not a safety function (no SIL/PL).
{{< /callout >}}

Sequence, commissioning, troubleshooting and an example that compiles are in the
[Tongs-Bus manual](https://git.forgeiec.io/ForgeIEC/tongs-core/wiki/Tongs-Bus-Manual).

---

## Segment Hierarchy

Tongs organizes industrial communication in a hierarchy familiar
from established PLC tools:

```tree {title="Bus systems: segments, devices and variables"}
Bus Systems
  Modbus TCP: Hall 1 (eth0) | active
    192.168.1.100 | Temperature Module (Slave 1)
      Temperature : INT (%IW0) | Subscribe
      Setpoint : INT (%QW10) | Publish
    192.168.1.101 | Pump (Slave 2)
  Modbus RTU: Lab (/dev/ttyUSB0)
  Unassigned (Scanner Pool)
    192.168.2.55 | Unknown
```

---

## Device Discovery

The integrated network scanner discovers field devices automatically:

- **ICMP ping scan** — determine reachable hosts in the subnet
- **Port scan** — check Modbus port (502) and other services
- **Register scan** — read Modbus registers and identify device type
- **FDD device catalog** — match known devices by their register signatures

Discovered devices land in the scanner pool and can be assigned to a
segment via drag-and-drop.

---

## Automatic Address Assignment

IEC addresses (`%IX`, `%QW`, `%MD`, etc.) are assigned globally and
without collisions. Existing addresses in global variable lists are
taken into account. The corresponding VAR_ANVIL transport blocks are
generated automatically.

---

## Direction Model

Each variable has a clear direction:

- **in** (Subscribe/Read) — bridge reads from field device, PLC receives
- **out** (Publish/Write) — PLC sends, bridge writes to field device

There is no "inout". The bridge filters: only "in" variables are read
(Modbus FC3), only "out" variables are written (Modbus FC5/FC6/FC16).

---

## Configuration

Segments and devices are configured in `config.toml`:

```toml
[[bus_segments]]
segment_id = "mb1"
protocol = "modbustcp"
name = "Hall 1"
enabled = true
interface = "eth0"

[bus_segments.settings]
port = "502"

[[bus_segments.devices]]
hostname = "temperature-module"
ip_address = "192.168.1.100"
slave_id = 1
```

---

## Technical Details

| Property | Value |
|----------|-------|
| **Language** | Rust |
| **Modbus Crate** | tokio-modbus 0.17 |
| **IPC** | Anvil bus (zero-copy shared memory) |
| **Process Model** | One daemon per active segment |
| **Platforms** | x86_64, ARM64, ARMv7 (Linux) |
| **Licence** | AGPL-3.0-or-later |

---

## Screens

{{< screenshot program="studio" name="network" alt="Network picture with interfaces, buses and devices" caption="The network picture: interfaces, the buses on them, the devices on the buses." >}}

{{< screenshot program="studio" name="device" alt="Device drawing with lit status lamps and properties" caption="Device view: the drawing from the device description, lamps lit by live values." >}}


<div style="text-align:center; padding: 2rem;">

**Tongs — The sure grip into the industrial periphery.**

blacksmith@forgeiec.io

</div>
