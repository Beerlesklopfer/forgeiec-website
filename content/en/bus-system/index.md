---
title: "Bus System"
summary: "Industrial communication with ForgeIEC"
---

## Hierarchical Bus System Management

ForgeIEC organizes industrial communication in a familiar segment
hierarchy following industry conventions:

```tree {title="Bus systems: segments, devices and variables"}
Bus Systems
  Modbus TCP: Hall 1 (eth0) | enabled
    192.168.1.100 | Temp Module (Slave 1)
      Temperature : INT (%IW0)
      Setpoint : INT (%QW10)
    192.168.1.101 | Pump (Slave 2)
  Modbus RTU: Lab (/dev/ttyUSB0)
  Unassigned (Scanner Pool)
    192.168.2.55 | Unknown
```

## Supported Protocols

| Protocol | Medium | Application |
|----------|--------|-------------|
| **Modbus TCP** {{< status "use" "available" >}} | Ethernet | Building automation, process control |
| **Modbus RTU** {{< status "use" "available" >}} | RS-485 (serial) | Sensors, simple field devices |
| **LoRaWAN** {{< status "wip" "in progress (focus)" >}} | Wireless | Sensors in agriculture and on wide-area plants |
| **EtherCAT** {{< status "wip" "skeleton, in progress" >}} | Ethernet (real-time) | Motion control, fast I/O |
| **PROFIBUS DP** {{< status "wip" "skeleton, in progress" >}} | Serial (fieldbus) | Manufacturing automation |
| **EtherNet/IP** {{< status "wip" "skeleton, in progress" >}} | Ethernet | Manufacturing automation |

## Automatic Address Assignment

IEC addresses (`%IX`, `%QW`, `%MD` etc.) are assigned globally without
collisions. Existing addresses in global variable lists are respected.

## Device Discovery

The integrated network scanner automatically detects Modbus-capable devices.
Discovered devices can be directly assigned to a segment.

## Change Tracking

Changes to bus variables are displayed in a clear diff dialog before being
transferred to the runtime system. The user retains full control.
