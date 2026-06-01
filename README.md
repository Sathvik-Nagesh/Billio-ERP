# 🏫 Billio - Professional School Fee Management ERP

<div align="center">
  
  [![GitHub release](https://img.shields.io/github/v/release/Sathvik-Nagesh/Billio?color=6366f1&style=for-the-badge)](https://github.com/Sathvik-Nagesh/Billio/releases)
  [![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Offline-0f172a?style=for-the-badge&logo=windows&logoColor=22d3ee)](https://github.com/Sathvik-Nagesh/Billio)
  [![Tech Stack](https://img.shields.io/badge/Stack-React%20%7C%20Vite%20%7C%20Electron-3b82f6?style=for-the-badge&logo=react)](https://github.com/Sathvik-Nagesh/Billio)
  [![Database](https://img.shields.io/badge/Database-SQLite%20(Local)-475569?style=for-the-badge&logo=sqlite&logoColor=0ea5e9)](https://github.com/Sathvik-Nagesh/Billio)

  <p align="center">
    <strong>An ultra-fast, premium offline-first School Fee Management & Receipt ERP system tailored specifically for Indian K-12 educational institutions.</strong>
  </p>

  ---
</div>

## ✨ Executive Overview

**Billio** is a high-performance desktop application designed to solve complex student fee collection, installment scheduling, automated receipting, and ID card printing for school administrations. Engineered with an offline-first paradigm using **Electron**, **React 19**, and **SQLite**, it ensures zero-latency operations, absolute data sovereignty, and elegant local backups.

From modern, professional dynamic receipt builders supporting Indian banks and UPI QR codes, to a powerful panel-based student ID Card Designer, Billio is built to empower school registrars with lightning-fast POS-style workflows and automated messaging.

---

## 🎨 Premium Visual Features & Customization

```
               ┌───────────────────────────────────────────────┐
               │              BILLIO ERP CORE                 │
               └───────┬───────────────────────────────┬───────┘
                       ▼                               ▼
       ┌──────────────────────────────┐ ┌──────────────────────────────┐
       │     RECEIPT TEMPLATES        │ │      ID CARD DESIGNER        │
       │  • Modern Minimal (Blue)     │ │  • Panel-Based Font Controls │
       │  • Traditional Indian (Grid) │ │  • Variable Logo & Seal Size │
       │  • Government-Style CBSE     │ │  • Watermark & Contrast      │
       └──────────────────────────────┘ └──────────────────────────────┘
```

### 1. High-Fidelity Receipt Engine
Instantly toggle between beautiful, standard **A4 layouts** engineered specifically for crystal-clear physical print quality:
*   **Modern Minimalist**: Standard clean blue theme with structured alignment, ideal for high-end modern academies.
*   **Traditional Indian**: Highly requested double-bordered grid format with detailed word translations (e.g., *"Rupees One Lakh Twenty-Three Thousand Only"*).
*   **CBSE-Style**: Comprehensive layout detailing affiliation keys, GSTIN credentials, and cashier-counterfoil signatures.

### 2. Panel-Based ID Card Designer
Custom design and print student ID cards en masse without switching to external design tools:
*   **Dynamic Customization**: Live sliders adjusting logo sizes, student signature dimensions, and school seal visibility.
*   **Visual Adjustments**: Built-in contrast modifiers, custom watermarks, and quick styling triggers.
*   **Dynamic QR Generator**: Encodes student admission numbers directly into scannable vectors instantly.

---

## 🚀 Key Modules & Capabilities

### ⚡ POS-Style Fee Collection
*   **Dynamic Installments**: View, toggle, and pay individual terms within a student's structure.
*   **Smart Concessions**: Automatically allocate student-specific scholarships and fee concessions proportionally across lines.
*   **Universal Search (`Ctrl + K`)**: Instantly retrieve any student, receipt, report, or configuration page from anywhere using fuzzy matching (`fuse.js`).
*   **UPI QR Generation**: Generates instant static UPI payment codes (via school parameters) embedded directly on receipts.

### 📊 Real-Time Analytics & Financial Reporting
*   **Visual Dashboards**: Track Month-on-Month collections, class-wise receivables, pending quotas, and outstanding statistics using hardware-accelerated **Chart.js** canvases.
*   **Class-Wise Fee Structuring**: Grid matrices enabling registrars to configure custom categories per standard in seconds.
*   **Tabular Reports**: Instantly export detailed Student Logs, Pending Dues list, and Daily Book entries to **Excel (`xlsx`)** or **PDF**.

### 📱 Communications & Utility Systems
*   **WhatsApp Reminders**: Direct links parsing personalized dues messages using placeholder tags (`{student_name}`, `{amount}`, `{due_date}`).
*   **Smart Backups**: Automated zip exports matching manual directory selections, preventing local data loss with standard system restorations.
*   **Automatic Updates**: Seamless background detection and installations powered by Github Releases.

---

## 🛠️ Technical Architecture & Stack

Billio is built on top of high-integrity, standard engineering frameworks:

*   **Runtime Shell**: Electron 32 (main & preload isolation for database access).
*   **Engine Core**: React 19 + TypeScript + Vite.
*   **Database System**: Local SQLite 3 via fast, native bindings using `better-sqlite3`.
*   **Styling**: Tailwind CSS V4 featuring clean, accessible CSS layouts for both light and dark systems.
*   **State Core**: Zustand 5 store system.
*   **Visual Math & Utilities**: `fuse.js` (fuzzy search), `qrcode` (UPI tags), `xlsx` (Excel sheets), `html2pdf.js` & `html2canvas` (PDF compilation).

---

## ⚙️ Development & Build Setup

### Prerequisites
Make sure your system contains standard native build dependencies for compiling `better-sqlite3` on Windows (Node-Gyp, Visual Studio C++ build tools, Python).

### 1. Installation
Clone the repository and install all required modules:
```powershell
npm install
```

### 2. SQLite Native Compilation
Recompile the SQLite driver to match the Electron runtime environment:
```powershell
npm run rebuild
```

### 3. Running Locally
Start the development server:
```powershell
npm run dev
```

---

## 🔄 Releasing Application Updates

The system supports silent, background updates when new releases are pushed to GitHub. Follow these steps to release an update:

1.  **Increment Version**: Open `package.json` and change the `"version"` string (e.g., from `"2.0.0"` to `"2.0.1"`).
2.  **Generate Bundle**:
    ```powershell
    npm run build
    ```
3.  **Pack and Publish**:
    ```powershell
    npx electron-builder --win -p always
    ```
    *Note: Ensure you have your `GH_TOKEN` environment variable set in your command-line environment prior to building.*

Once compiled, the application auto-updater detects the release in the background, downloads files, and prompts the administrator to restart.

---

<div align="center">
  <sub>Developed with ❤️ by <a href="https://github.com/Sathvik-Nagesh">Sathvik Nagesh</a>. Designed to bring operational efficiency to Indian schools.</sub>
</div>
