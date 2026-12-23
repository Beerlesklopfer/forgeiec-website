---
title: "Tongs"
description: "Feldbus-Bridges — Modbus TCP/RTU, LoRaWAN, EtherCAT, PROFIBUS, EtherNet/IP als eigenständige Prozesse"
weight: 6
---

## Die Zange

Die Zange greift ins Feuer und holt das glühende Werkstück heraus.
**Tongs** sind die Feldbus-Bridges der ForgeIEC-Plattform — sie greifen
in die industrielle Peripherie und bringen Prozessdaten sicher zum
SPS-Kern.

---

## Unterstützte Protokolle

<div class="table-nowrap-code">

| Protokoll | Bridge | Medium | Status |
|-----------|--------|--------|--------|
| **Modbus TCP** | `tongs-modbustcp` | Ethernet | {{< status "use" "verfügbar" >}} |
| **Modbus RTU** | `tongs-modbusrtu` | RS-485 (seriell) | {{< status "use" "verfügbar" >}} |
| **LoRaWAN** | `tongs-lorawan` | Funk (Sensorik für Landwirtschaft und weitläufige Anlagen) | {{< status "wip" "in Arbeit (Schwerpunkt)" >}} |
| **EtherCAT** | `tongs-ethercat` | Ethernet (Echtzeit) | {{< status "wip" "Gerüst, in Arbeit" >}} |
| **PROFIBUS DP** | `tongs-profibus` | Seriell (Feldbus) | {{< status "wip" "Gerüst, in Arbeit" >}} |
| **EtherNet/IP** | `tongs-ethernetip` | Ethernet | {{< status "wip" "Gerüst, in Arbeit" >}} |

</div>

<!-- ENTWURF: Laut Audit W-14 liefert das Paket forgeiec-anvil-server kein tongs-modbusrtu aus; der Eigentümer nennt Modbus RTU verfügbar. Auslieferung prüfen. -->

---

## Architektur: Ein Prozess pro Segment

Jede Bridge läuft als eigenständiger Prozess. Der Anvil-Server (anvild) startet, überwacht
und restartet Bridges automatisch. Ein Absturz einer Bridge beeinträchtigt
weder den SPS-Kern noch andere Bridges.

<div class="figure-breakout">
{{< figure-svg name="system-overview" caption="Prozesse und Verbindungen. Graue Pfeile: Daten. Farbige Leitung: der Tongs-Bus nach I²C-Vorbild; über ihn parametriert anvild die Tongs und die Geräte daran (Adressen als Beispiel). Jede Tongs hängt an beiden Bussen." >}}
Oben links das ForgeIEC Studio auf dem Arbeitsplatz. Es ist über gRPC mit dem Anvil-Server (anvild) auf der Steuerung verbunden. anvild startet den SPS-Zyklus forgeiec_plc als eigenen Prozess. Beide hängen am Anvil-Bus (Shared Memory, gemeinsamer Speicher), auf dem Prozessdaten, Status und Diagnose laufen. Auf demselben Speicher läuft der Tongs-Bus als Steuerebene. Er ist nach dem Vorbild von I²C gezeichnet und gebaut: eine gemeinsame Leitung, an der der Master anvild (Adresse 0x01) und alle Tongs (ab 0x20) hängen, jeder mit eigener Adresse. Elektrisch ist es kein I²C. Darunter je Bussegment ein Tongs-Prozess (Modbus TCP/RTU, LoRaWAN in Arbeit, weitere) sowie Hearth, die Bedienoberfläche als Vorschau. Jede Tongs hängt an beiden Bussen: Über den Anvil-Bus tauscht sie Prozessdaten aus und meldet Status und Diagnose, über den Tongs-Bus bekommt sie Adresse, Herzschlag, Parameter und Befehle. Hearth liest vom Anvil-Bus. Die Tongs sprechen mit den Feldgeräten, Hearth liefert Bildschirme an Browser auf Panel oder Tablet. Rechts der Fernzugriff Rivet (in Entwicklung): Ein Gateway im LAN der Steuerung baut nur ausgehende Verbindungen zu einem zentralen Server auf, über den ein Handy mit WireGuard-App die freigegebene Steuerung erreicht.
{{< /figure-svg >}}
</div>

Für jedes aktive Segment aus der `config.toml` startet anvild einen Prozess:

```mermaid
flowchart LR
  accTitle: Prozesse unter anvild
  accDescr: anvild startet je Segment eine Bridge. Zwei Mal tongs-modbustcp für mb1 und mb2, tongs-ethercat für ec1, tongs-profibus für pb1
  A["anvild<br/>startet und überwacht<br/>je Segment eine Bridge"]
  M1["tongs-modbustcp<br/>--config config.toml<br/>--segment mb1"]
  M2["tongs-modbustcp<br/>--config config.toml<br/>--segment mb2"]
  E1["tongs-ethercat<br/>--config config.toml<br/>--segment ec1"]
  P1["tongs-profibus<br/>--config config.toml<br/>--segment pb1"]
  A --> M1
  A --> M2
  A --> E1
  A --> P1
```

Jede Bridge hängt an zwei Bussen im gemeinsamen Speicher: Der Anvil-Bus
überträgt die Prozesswerte, der Tongs-Bus parametriert die Zangen (Tongs) und
die Geräte daran. [Warum zwei Busse?](/de/architektur/#zwei-busse)

---

## Der Tongs-Bus: die Steuerebene

**Stand:** {{< status "wip" "wird gerade umgesetzt" >}}

Der Tongs-Bus parametriert die Zangen (Tongs) und die Geräte daran. Vorbild ist
I²C: ein Master (anvild), adressierte Teilnehmer, eine Alarmabfrage
(Alert Response). Er läuft im gemeinsamen Speicher der Steuerung, nicht über ein Kabel.

| Der Tongs-Bus trägt | Er trägt nie |
|---------------------|--------------|
| Adressen und Herzschlag | Prozesswerte: sie laufen auf eigenen Topics |
| Parameter und Befehle | Feldbus-Telegramme |
| Status, Ereignisse, Diagnose | Daten zwischen zwei Maschinen |

**Nur der Master schreibt.** Ein geänderter Parameter landet zuerst in einem
Entwurf und wird erst nach einer Prüfung wirksam.

**Bei Ausfall des Masters** beendet sich jede Tongs am Bus: Bleibt der
Herzschlag aus (Vorgabe 3 Sekunden), schreibt sie keine alten Werte mehr ins
Feld. Die Feldgeräte gehen über ihre eigene Überwachung in den sicheren
Zustand; diese Überwachung muss im Gerät eingestellt sein. Stürzt eine
einzelne Bridge ab, laufen die anderen weiter.

{{< callout type="note" title="Stand 23.12.2026" >}}
Veröffentlicht sind das Protokoll, die Anbindung für eine Tongs und das
Parametermodell. Der Master in anvild und die Anzeige im Studio sind
geschrieben und getestet und werden gerade eingebaut. Die vorhandenen Bridges
(Modbus, EtherCAT, PROFIBUS, EtherNet/IP) stellen wir gerade auf den Bus um;
die Herzschlag-Regel gilt für eine Bridge, sobald sie umgestellt ist. In einer
veröffentlichten Version ist der Bus noch nicht enthalten. Authentifizierung und
Verschlüsselung auf dem Bus sind spezifiziert, nicht gebaut. Der Tongs-Bus ist
keine Sicherheitsfunktion (kein SIL/PL).
{{< /callout >}}

Ablauf, Inbetriebnahme, Fehlersuche und ein übersetzbares Beispiel stehen im
[Tongs-Bus-Handbuch](https://git.forgeiec.io/ForgeIEC/tongs-core/wiki/Tongs-Bus-Manual) (englisch).

---

## Segment-Hierarchie

Tongs organisiert die industrielle Kommunikation in einer
aus etablierten SPS-Werkzeugen gewohnten Hierarchie:

```tree {title="Bussysteme: Segmente, Geräte und Variablen"}
Bussysteme
  Modbus TCP: Halle 1 (eth0) | aktiv
    192.168.1.100 | Temperaturmodul (Slave 1)
      Temperatur : INT (%IW0) | Subscribe
      Sollwert : INT (%QW10) | Publish
    192.168.1.101 | Pumpe (Slave 2)
  Modbus RTU: Labor (/dev/ttyUSB0)
  Unzugeordnet (Scanner-Pool)
    192.168.2.55 | Unbekannt
```

---

## Geräteerkennung

Der integrierte Netzwerk-Scanner erkennt Feldgeräte automatisch:

- **ICMP Ping-Scan** — Erreichbare Hosts im Subnetz ermitteln
- **Port-Scan** — Modbus-Port (502) und weitere Dienste prüfen
- **Register-Scan** — Modbus-Register auslesen und Gerätetyp identifizieren
- **FDD-Gerätekatalog** — Bekannte Geräte anhand ihrer Register-Signaturen
  zuordnen

Gefundene Geräte landen im Scanner-Pool und können per Drag-and-Drop
einem Segment zugeordnet werden.

---

## Automatische Adressvergabe

IEC-Adressen (`%IX`, `%QW`, `%MD` etc.) werden global und kollisionsfrei
vergeben. Bestehende Adressen in globalen Variablenlisten werden
berücksichtigt. Die zugehörigen VAR_ANVIL-Transportblöcke werden
automatisch generiert.

---

## Richtungsmodell

Jede Variable hat eine eindeutige Richtung:

- **in** (Subscribe/Read) — Bridge liest vom Feldgerät, SPS empfängt
- **out** (Publish/Write) — SPS sendet, Bridge schreibt zum Feldgerät

Es gibt kein "inout". Die Bridge filtert: nur "in"-Variablen werden
gelesen (Modbus FC3), nur "out"-Variablen werden geschrieben
(Modbus FC5/FC6/FC16).

---

## Konfiguration

Segmente und Geräte werden in `config.toml` konfiguriert:

```toml
[[bus_segments]]
segment_id = "mb1"
protocol = "modbustcp"
name = "Halle 1"
enabled = true
interface = "eth0"

[bus_segments.settings]
port = "502"

[[bus_segments.devices]]
hostname = "temperaturmodul"
ip_address = "192.168.1.100"
slave_id = 1
```

---

## Technische Details

| Eigenschaft | Wert |
|-------------|------|
| **Sprache** | Rust |
| **Modbus-Crate** | tokio-modbus 0.17 |
| **IPC** | Anvil-Bus (Zero-Copy Shared Memory) |
| **Prozessmodell** | Ein Daemon pro aktivem Segment |
| **Plattformen** | x86_64, ARM64, ARMv7 (Linux) |
| **Lizenz** | AGPL-3.0-or-later |

---

## Ansichten

{{< screenshot program="studio" name="network" alt="Netzbild mit Schnittstellen, Bussen und Geräten" caption="Das Netzbild: Schnittstellen, Busse darauf, Geräte daran." >}}

{{< screenshot program="studio" name="device" alt="Gerätezeichnung mit leuchtenden Statuslampen und Eigenschaften" caption="Geräteansicht: die Zeichnung aus der Gerätebeschreibung, Lampen mit Live-Werten." >}}


<div style="text-align:center; padding: 2rem;">

**Tongs — Der sichere Griff in die industrielle Peripherie.**

blacksmith@forgeiec.io

</div>
