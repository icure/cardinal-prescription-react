# Cardinal Prescription React

![ui-component](https://img.shields.io/badge/ui--component-1f6feb)
![belgium](https://img.shields.io/badge/belgium-d97706)
![switzerland](https://img.shields.io/badge/switzerland-d97706)
![cardinal](https://img.shields.io/badge/cardinal-7c3aed)
![e-prescription](https://img.shields.io/badge/e--prescription-7c3aed)
![sam](https://img.shields.io/badge/sam-7c3aed)
![react](https://img.shields.io/badge/react-555555)
![typescript](https://img.shields.io/badge/typescript-555555)
[![npm version](https://img.shields.io/npm/v/@icure/cardinal-prescription-be-react)](https://www.npmjs.com/package/@icure/cardinal-prescription-be-react)

React components that let healthcare professionals search for medicines, create electronic prescriptions, and send and print them.

> **Note:**
> Belgium has the complete flow, from search to sending with Recip-e. Switzerland has medication search only.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [Quick start](#quick-start)
- [Available components and how to use them](#available-components-and-how-to-use-them)
- [Available APIs](#available-apis)
- [Theming](#theming)
- [Switzerland (medINDEX) support](#switzerland-medindex-support)
- [Run the demo](#run-the-demo)
- [Before going to production](#before-going-to-production)
- [Changelog](#changelog)
- [Related projects](#related-projects)
- [Help](#help)
- [License](#license)

## Features

| Feature                                                                | Belgium | Switzerland |
| ---------------------------------------------------------------------- | ------- | ----------- |
| Medication search                                                      | SAM v2  | medINDEX    |
| Regulatory information on each medicine                                | Yes     | Yes         |
| eHealth certificate, stored encrypted in the browser                   | Yes     | -           |
| Create and modify prescriptions, with structured or free-text posology | Yes     | -           |
| Send prescriptions to Recip-e                                          | Yes     | -           |
| Print prescriptions                                                    | Yes     | -           |

The interface is available in French, Dutch, German and English. You can adapt the colors and sizes, and use dark mode.

## Requirements

- React 18 or 19 (`react` and `react-dom` are the only peer dependencies)
- A modern bundler (Vite, webpack 5, Next.js). The library ships ESM and CJS builds and depends on
  `@icure/cardinal-be-sam-sdk`, which is ESM-only. If you load the library in Node.js with `require`, you need
  Node.js 20.19 or later (or 22.12 or later).

For Belgium:

- An iCure account for a healthcare professional, to access SAM. In the [Cockpit](https://cockpit.icure.dev), [create the healthcare professional](https://docs.icure.com/cockpit/how-to/how-to-manage-hcp#creating-an-hcp), then [generate an authentication token](https://docs.icure.com/cockpit/how-to/how-to-manage-hcp#generating-an-authentication-token).
- A valid eHealth certificate (acceptance or production), to send prescriptions
- The SSIN and NIHII number of the prescriber, and the patient's name, SSIN and date of birth

For Switzerland:

- The address of a medINDEX server. It needs no account or certificate.

## Installation

For Belgium:

```bash
npm install @icure/cardinal-prescription-be-react @icure/cardinal-be-sam-sdk @icure/be-fhc-lite-api
```

For Switzerland:

```bash
npm install @icure/cardinal-prescription-be-react @icure/medindex-sdk
```

`styled-components` 6, `react-hook-form`, `jsbarcode` and `uuid` are installed with the library.

## Quick start

### Belgium

This example shows the medication search:

```tsx
import { useEffect, useMemo, useState } from 'react'
import { createMedicationProvider, MedicationSearch } from '@icure/cardinal-prescription-be-react'
import { CardinalBeSamSdk, Credentials, type SamV2Api } from '@icure/cardinal-be-sam-sdk'

// The demo app uses this address. See "Before going to production".
const ICURE_URL = 'https://nightly.icure.cloud'

export const BelgianSearch = ({ username, password }: { username: string; password: string }) => {
  const [sam, setSam] = useState<SamV2Api>()

  useEffect(() => {
    CardinalBeSamSdk.initialize(undefined, ICURE_URL, new Credentials.UsernamePassword(username, password))
      .then((sdk) => setSam(sdk.sam))
      .catch(console.error)
  }, [username, password])

  // 'P' is for public pharmacies
  const provider = useMemo(() => sam && createMedicationProvider({ country: 'be', sdk: sam, deliveryEnvironment: 'P' }), [sam])

  if (!provider) return <p>Loading...</p>
  return <MedicationSearch medicationProvider={provider} onAddPrescription={(medication) => console.log(medication.title)} disableInputEventsTracking={false} />
}
```

The `username` is the email address of the healthcare professional, and the `password` is the authentication token.

For the complete flow (certificate, search, prescription, sending and printing), see [`BelgiumTab.tsx`](https://github.com/icure/cardinal-prescription-react/blob/main/packages/demo-app/src/tabs/BelgiumTab.tsx) in the demo app.

### Switzerland

```tsx
import { createMedicationProvider, MedicationSearch } from '@icure/cardinal-prescription-be-react'
import { MedIndexClient } from '@icure/medindex-sdk'

const client = new MedIndexClient({
  baseUrl: 'http://localhost:8080/rest/v2/medindex', // The address of your medINDEX server
  fetch: window.fetch.bind(window), // Needed in browsers
})
const provider = createMedicationProvider({ country: 'ch', client })

export const SwissSearch = () => (
  <MedicationSearch medicationProvider={provider} onAddPrescription={(medication) => console.log(medication.title)} disableInputEventsTracking={false} />
)
```

One search covers product names, active substances and ATC codes. For more, see [Switzerland (medINDEX) support](#switzerland-medindex-support).

## Available components and how to use them

| Component                 | Purpose                                              | Country              |
| ------------------------- | ---------------------------------------------------- | -------------------- |
| `PractitionerCertificate` | Uploads, unlocks and checks the eHealth certificate  | Belgium              |
| `MedicationSearch`        | Searches for medicines                               | Belgium, Switzerland |
| `PrescriptionModal`       | Creates or modifies a prescription                   | Belgium              |
| `PrescriptionList`        | Lists the prescriptions, with send and print buttons | Belgium              |
| `PrescriptionPrintModal`  | Shows a printable version                            | Belgium              |
| `MedicationCard`          | Shows one medicine with its regulatory information   | Belgium, Switzerland |
| `Button`                  | The library's standard button                        | Belgium, Switzerland |

The examples below use the same names as [`BelgiumTab.tsx`](https://github.com/icure/cardinal-prescription-react/blob/main/packages/demo-app/src/tabs/BelgiumTab.tsx) in the demo app, which holds the state and the handlers.

### `<PractitionerCertificate />`

Shows the form to upload the certificate or to type its password, and the result of the check. The component only
shows the form: your handlers store and check the certificate with the [certificate functions](#certificate).

```tsx
import { PractitionerCertificate } from '@icure/cardinal-prescription-be-react'

export const Certificate = () => (
  <PractitionerCertificate
    certificateValid={isCertificateValid}
    certificateUploaded={certificateUploaded}
    errorWhileVerifyingCertificate={errorWhileVerifyingCertificate}
    onUploadCertificate={onUploadCertificate}
    onDecryptCertificate={onDecryptCertificate}
    onResetCertificate={onResetCertificate}
    hcpSsin={hcp.ssin}
  />
)
```

| Prop                             | Type                                                         | Meaning                                                                                                                                                       |
| -------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `certificateValid`               | `boolean`                                                    | The certificate and its password were checked.                                                                                                                |
| `certificateUploaded`            | `boolean`                                                    | A certificate is saved in the browser.                                                                                                                        |
| `errorWhileVerifyingCertificate` | `string \| undefined`                                        | The error to show after a failed check.                                                                                                                       |
| `onUploadCertificate`            | `(certificateData: ArrayBuffer, passphrase: string) => void` | Called with a new certificate file and its password.                                                                                                          |
| `onDecryptCertificate`           | `(passphrase: string) => void`                               | Called with the password of a certificate that is already saved.                                                                                              |
| `onResetCertificate`             | `() => void`                                                 | Called when the user goes back to the upload form.                                                                                                            |
| `hcpSsin`                        | `string` (optional)                                          | When set, the form looks in the browser storage itself to choose between the upload form and the password-only form. Otherwise it uses `certificateUploaded`. |

### `<MedicationSearch />`

Searches for medicines with the `MedicationProvider` you give it: SAM for Belgium or medINDEX for Switzerland (see
[Configure a medication provider](#configure-a-medication-provider)). It calls `onAddPrescription` when the user picks
a medicine.

```tsx
import { MedicationSearch } from '@icure/cardinal-prescription-be-react'

export const Search = () => (
  <MedicationSearch medicationProvider={medicationProvider} onAddPrescription={onCreatePrescription} disableInputEventsTracking={isPrescriptionModalOpen} />
)
```

| Prop                         | Type                                                                        | Meaning                                                                                                        |
| ---------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `medicationProvider`         | `MedicationProvider`                                                        | Where the medicines come from.                                                                                 |
| `onAddPrescription`          | `(medication: MedicationType, cheapAlternatives: MedicationType[]) => void` | Called with the medicine the user picked and its cheaper alternatives (Belgium; always empty for Switzerland). |
| `disableInputEventsTracking` | `boolean`                                                                   | Set it to `true` while the prescription window is open, so that the search stops reacting to the keyboard.     |
| `searchPlaceholder`          | `string` (optional)                                                         | Replaces the placeholder of the search field.                                                                  |
| `short`                      | `boolean` (optional)                                                        | Passed to the medication cards of the results.                                                                 |

### `<PrescriptionModal />`

The window to create or modify a prescription. It needs the SAM `sdk` (a `SamV2Api`), which it uses for the standard
dosages and the cheaper alternatives.

To create a prescription:

```tsx
import { PrescriptionModal } from '@icure/cardinal-prescription-be-react'

export const CreatePrescription = () => (
  <PrescriptionModal
    sdk={cardinalBeSamInstance}
    modalMood="create"
    medicationToPrescribe={medicationToPrescribe}
    alternativeCheapMedications={alternativeCheapMedications}
    standardDosageContext={{ ageInYears: 30, weightInKg: 70 }}
    onClose={onClosePrescriptionModal}
    onSubmit={onSubmitCreatePrescription}
  />
)
```

To modify a prescription:

```tsx
import { PrescriptionModal } from '@icure/cardinal-prescription-be-react'

export const ModifyPrescription = () => (
  <PrescriptionModal
    sdk={cardinalBeSamInstance}
    modalMood="modify"
    prescriptionToModify={prescriptionToModify}
    onClose={onClosePrescriptionModal}
    onSubmit={onSubmitModifyPrescription}
  />
)
```

| Prop                          | Type                                         | Meaning                                                                                                    |
| ----------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `sdk`                         | `SamV2Api`                                   | The SAM API of `@icure/cardinal-be-sam-sdk`.                                                               |
| `modalMood`                   | `'create' \| 'modify'`                       | What the window does.                                                                                      |
| `medicationToPrescribe`       | `MedicationType` (optional)                  | The medicine to prescribe, for `create`.                                                                   |
| `prescriptionToModify`        | `PrescribedMedicationType` (optional)        | The prescription to change, for `modify`.                                                                  |
| `alternativeCheapMedications` | `MedicationType[]` (optional)                | The cheaper alternatives that `MedicationSearch` gave to `onAddPrescription`. The user can swap one in.    |
| `standardDosageContext`       | `StandardDosageContext` (optional)           | `{ ageInYears?, weightInKg?, renalFunctionMlPerMin? }` of the patient, to filter the SAM standard dosages. |
| `onClose`                     | `() => void`                                 | Called when the user closes the window.                                                                    |
| `onSubmit`                    | `(meds: PrescribedMedicationType[]) => void` | Called with the prescriptions. A series gives several prescriptions.                                       |
| `posologyEditor`              | `PosologyEditorComponent` (optional)         | Your own posology editor. See [Custom posology editor](#custom-posology-editor-posologyeditor).            |

#### Custom posology editor (`posologyEditor`)

By default the modal offers a free-text posology field with parser suggestions and SAM standard dosages; the text is
parsed into an FHC regimen at submit time. A host can replace that field with its own editor (a visual posology
module, for instance) through the optional `posologyEditor` prop, a React component receiving `PosologyEditorProps`:

```tsx
import type { PosologyEditorProps } from '@icure/cardinal-prescription-be-react'

const MyPosologyEditor = ({ id, label, value, context, onChange, errorMessage, errorMessageId }: PosologyEditorProps) => (
  <div>
    <label htmlFor={id}>{label}</label>
    <input
      id={id}
      value={value.text}
      aria-invalid={!!errorMessage}
      aria-describedby={errorMessageId}
      onChange={(e) => onChange({ regimen: value.regimen, text: e.target.value })}
    />
    {/* ... build value.regimen (FHC RegimenItem[]) from context.medication, context.standardDosages ... */}
  </div>
)

export const CreatePrescription = () => (
  <PrescriptionModal sdk={sam} medicationToPrescribe={medication} modalMood="create" onClose={close} onSubmit={submit} posologyEditor={MyPosologyEditor} />
)
```

| Prop                              | Type                                       | Meaning                                                                                                                                               |
| --------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                              | `string`                                   | Id for the editor's main control (`dosage`), so the label and validation target it.                                                                   |
| `label`                           | `string`                                   | Translated field label; the editor renders it.                                                                                                        |
| `value`                           | `{ regimen: RegimenItem[]; text: string }` | Current posology: the regimen (`@icure/be-fhc-lite-api` `RegimenItem[]`) and text of the prescription being modified, or `{ regimen: [], text: '' }`. |
| `context.medication`              | `MedicationType \| undefined`              | The product being prescribed (undefined when modifying a free-text prescription).                                                                     |
| `context.prescriptionToModify`    | `PrescribedMedicationType \| undefined`    | The prescription being modified.                                                                                                                      |
| `context.language`                | `'fr' \| 'nl' \| 'de' \| 'en'`             | Current library language.                                                                                                                             |
| `context.standardDosages`         | `RegimenItem[]` (`@icure/medication-sdk`)  | SAM standard dosages of the product's VMP group, filtered by `standardDosageContext`.                                                                 |
| `context.standardDosageContext`   | `StandardDosageContext \| undefined`       | The patient context passed to the modal.                                                                                                              |
| `onChange`                        | `(value: PosologyEditorValue) => void`     | Call on every change.                                                                                                                                 |
| `errorMessage` / `errorMessageId` | `string \| undefined` / `string`           | The modal's validation message (a posology is required), shown below the editor in the element with `errorMessageId`.                                 |

On submit the modal sends the editor's `text` as `Medication.instructionForPatient` and its `regimen` as
`Medication.regimen`, **as returned** (the text is not re-parsed; an empty regimen means a text-only posology and is
sent as no regimen). With a slot, the library's own free-text field, suggestions and standard-dosage panel are not
rendered: the standard dosages reach the editor through `context`. The editor is rendered inside a wrapper carrying
`data-cp-slot`, which the library's scoped reset skips, so the host's own styles apply unchanged inside it. Without the
prop, nothing changes.

### `<PrescriptionList />`

Lists the prescriptions. Each prescription that is not sent yet has buttons to modify and delete it. A sent
prescription shows its Recip-e identifier (RID).

```tsx
import { PrescriptionList } from '@icure/cardinal-prescription-be-react'

export const Prescriptions = () => (
  <PrescriptionList
    prescribedMedications={prescriptions}
    handleModifyPrescription={onModifyPrescription}
    handleDeletePrescription={onDeletePrescription}
    handleSendPrescriptions={handleSendPrescriptions}
    handlePrintPrescriptions={handlePrintPrescriptions}
  />
)
```

| Prop                       | Type                                             | Meaning                                |
| -------------------------- | ------------------------------------------------ | -------------------------------------- |
| `prescribedMedications`    | `PrescribedMedicationType[]`                     | The prescriptions to show.             |
| `handleModifyPrescription` | `(medication: PrescribedMedicationType) => void` | Called when the user clicks modify.    |
| `handleDeletePrescription` | `(medication: PrescribedMedicationType) => void` | Called when the user clicks delete.    |
| `handleSendPrescriptions`  | `() => Promise<void>` (optional)                 | Called when the user clicks send.      |
| `handlePrintPrescriptions` | `() => Promise<void>` (optional)                 | Called when the user clicks print.     |
| `hideSectionsTitles`       | `boolean` (optional)                             | Hides the titles of the list sections. |

### `<PrescriptionPrintModal />`

Shows the prescriptions as a document, with a barcode for each RID, and opens the print window of the browser.
`HealthcareParty` and `Patient` are types of `@icure/be-fhc-lite-api`.

```tsx
import { PrescriptionPrintModal } from '@icure/cardinal-prescription-be-react'

export const PrintPrescriptions = () => (
  <PrescriptionPrintModal prescribedMedications={prescriptions} prescriber={hcp} patient={patient} closeModal={onClosePrescriptionPrintModal} />
)
```

### `MedicationCard` and `Button`

Use these two components to build your own flow, for example for Switzerland, where there is no prescription window.
`MedicationCard` is the card of the search results. With `readOnly`, the user cannot click or expand the card, and the
card shows no summary badges (such as the price) and no expanded panel.

```tsx
import { Button, MedicationCard, type MedicationType } from '@icure/cardinal-prescription-be-react'

export const Draft = ({ medication, onRemove }: { medication: MedicationType; onRemove: () => void }) => (
  <div>
    <MedicationCard medication={medication} handleAddPrescription={() => {}} id={`draft-${medication.id}`} readOnly />
    <Button title="Remove" view="outlined" handleClick={onRemove} />
  </div>
)
```

`Button` takes `title`, `view` (`'primary'`, `'outlined'` or `'withSpinner'`), `handleClick`, and the attributes of an
HTML button.

## Available APIs

| Function                       | Purpose                                                           |
| ------------------------------ | ----------------------------------------------------------------- |
| `createMedicationProvider`     | Connects the search to SAM or medINDEX                            |
| `cardinalLanguage`             | Sets the language: `fr`, `nl`, `de` or `en`                       |
| `uploadAndEncryptCertificate`  | Encrypts the certificate and saves it in the browser              |
| `loadCertificateInformation`   | Finds a saved certificate                                         |
| `validateDecryptedCertificate` | Checks the certificate and its password                           |
| `deleteCertificate`            | Deletes a saved certificate                                       |
| `createIndexedDbTokenStore`    | Creates the cache that the certificate check and the sending need |
| `fetchSamVersion`              | Gets the SAM version, which is needed to send prescriptions       |
| `sendRecipe`                   | Sends a prescription to Recip-e                                   |
| `verifyCertificateWithSts`     | Checks that the prescriber can get an eHealth token               |

### Configure a medication provider

`MedicationSearch` works with a `MedicationProvider`. Create one with `createMedicationProvider` and choose the
`country`:

```tsx
import { createMedicationProvider } from '@icure/cardinal-prescription-be-react'
import { MedIndexClient } from '@icure/medindex-sdk'

// Belgium: `sam` is the SAM API (see "Connect to SAM" below). 'P' is for public pharmacies.
const beProvider = createMedicationProvider({ country: 'be', sdk: sam, deliveryEnvironment: 'P' })

// Switzerland: a MedIndexClient of `@icure/medindex-sdk`.
const chProvider = createMedicationProvider({ country: 'ch', client: new MedIndexClient({ baseUrl: MEDINDEX_URL, fetch: window.fetch.bind(window) }) })
```

The classes behind it, `SamMedicationProvider` and `MedIndexMedicationProvider`, are exported too. A search that fails
rejects with `MedicationNotFoundError`, `MedicationSearchValidationError` or `MedicationProviderUnavailableError`, for
both countries.

### Connect to SAM

```tsx
import { CardinalBeSamSdk, Credentials } from '@icure/cardinal-be-sam-sdk'
import { fetchSamVersion } from '@icure/cardinal-prescription-be-react'

const cardinalBeSamApi = await CardinalBeSamSdk.initialize(undefined, ICURE_URL, new Credentials.UsernamePassword(username, password))
const sam = cardinalBeSamApi.sam // A SamV2Api: give it to createMedicationProvider and to PrescriptionModal

// A SamVersion, or undefined when the request fails. sendRecipe needs `samVersion.version`.
const samVersion = await fetchSamVersion(sam)
```

### Set the language

The language is French by default. It applies to the interface, to the medication search and to the prescriptions
that you send.

```tsx
import { cardinalLanguage } from '@icure/cardinal-prescription-be-react'

cardinalLanguage.setLanguage('nl') // 'fr', 'nl', 'de' or 'en'
const language = cardinalLanguage.getLanguage()
```

### Certificate

The certificate is encrypted with its password (PBKDF2 and AES-GCM) and saved in IndexedDB, under the SSIN of the
prescriber.

```tsx
import {
  cardinalLanguage,
  createIndexedDbTokenStore,
  deleteCertificate,
  loadCertificateInformation,
  uploadAndEncryptCertificate,
  validateDecryptedCertificate,
} from '@icure/cardinal-prescription-be-react'

// Create the token store one time and use the same one to check and to send.
const tokenStore = createIndexedDbTokenStore()

// Encrypt a certificate file (an ArrayBuffer) and save it.
await uploadAndEncryptCertificate(hcp.ssin, passphrase, certificateData)

// Find a saved certificate. The result is still encrypted; it is undefined when there is none.
const certificateUploaded = !!(await loadCertificateInformation(hcp.ssin))

// Check the saved certificate and its password with the eHealth platform.
const validation = await validateDecryptedCertificate(hcp, passphrase, tokenStore, FHC_URL)
if (!validation.status) {
  // validation.error has the message in each language. It is undefined when the password is wrong.
  console.error(validation.error?.[cardinalLanguage.getLanguage()])
}

// Delete the saved certificate.
await deleteCertificate(hcp.ssin)
```

`hcp` is a `HealthcareParty` of `@icure/be-fhc-lite-api`, with the `ssin` and `nihii` of the prescriber.

A `TokenStore` is an object with `put(key, value)` and `get(key)`. You can write your own: `get` must resolve to
`undefined` when it finds nothing, and must not reject. `createIndexedDbTokenStore()` opens its database only when it
is first used.

### Send a prescription to Recip-e

```tsx
import { sendRecipe } from '@icure/cardinal-prescription-be-react'

const result = await sendRecipe(
  {
    vendor, // { vendorName, vendorEmail, vendorPhone }
    samPackage, // { packageName, packageVersion }
  },
  samVersion.version, // From fetchSamVersion
  hcp, // The prescriber: a HealthcareParty with ssin and nihii
  patient, // A Patient with firstName, lastName, ssin and dateOfBirth
  prescribedMedication, // One PrescribedMedicationType from PrescriptionModal
  passphrase, // The password of the certificate
  FHC_URL, // The Freehealth Connector address
  tokenStore, // Needed with a password
)
const rid = result[0]?.rid // The Recip-e identifier of the prescription
```

`sendRecipe` rejects when the prescriber has no `ssin` or `nihii`, when it cannot read the certificate, and with
`MissingStsTokenError` when it gets no eHealth token. In these cases it sends nothing.

#### Send with your own connector credentials

If your application already has the eHealth connector credentials (its own certificate import and token renewal), give
them in place of the password. The library then reads nothing from its certificate storage, requests no token and
needs no `TokenStore`:

```ts
import { sendRecipe, verifyCertificateWithSts, type ConnectorCredentials } from '@icure/cardinal-prescription-be-react'

// Or a function that returns them (sync or async), read when the send happens.
const credentials: ConnectorCredentials = { keystoreId, passphrase, tokenId }
await verifyCertificateWithSts(hcp, credentials, undefined, FHC_URL) // { status: true } when the connector accepts the token
const result = await sendRecipe(config, samVersion.version, hcp, patient, prescribedMedication, credentials, FHC_URL)
```

A missing token (`tokenId: null`) rejects with `MissingStsTokenError`, and nothing is sent.

#### Dates

The `deliveryDate` of the prescription is its start (`beginMoment`, today when unset). Its `expirationDate` is the
"executable until" date (`endMoment`), or 90 days after the start when unset. (Before 0.3.0 the expiration was the
start date.)

The expiration is never later than one year minus one day after the start, nor than one year minus one day after the
day the prescription is sent. Recip-e limits the date of the request but not the date of the Kmehr, and then refuses
the prescription as badly formed (ERR200018 / ERR200019). So:

- `sendRecipe` brings a later date back to that limit, in the request and in the medication it sends.
- `PrescriptionModal` offers no later "executable until" date, uses that limit by default and refuses a later one.
- The prescriptions that `PrescriptionModal` creates have the same limit, including the later ones of a series.

#### Console

The library writes no SSIN, password or posology text to `console.*`.

### Regulatory badges

The information shown on a medication card comes from a registry of badges. The badges of Belgium and Switzerland
register themselves when the library is imported. `registerRegulatoryBadge(country, key, Component, placement)` adds
or replaces one, and `getRegulatoryBadges(country, placement)` lists them. The `placement` is `'summary'`, `'detail'`
or `'expanded'`.

## Theming

Every visual value of the public components (typography, control heights, radii, critical / caution / ok states,
surfaces, borders, buttons and icons) reads a CSS custom property with the library's own value as its fallback, for
example `var(--cp-color-surface, #ffffff)`. A host skins the library by setting `--cp-*` properties on any ancestor;
the library's class names are not a contract. All properties share the `--cp-` prefix, and `themeTokens` (exported)
lists them at runtime.

```css
/* e.g. in the host's stylesheet */
:root {
  --cp-font-family: 'Atkinson Hyperlegible Next', sans-serif;
  --cp-color-surface: var(--surface);
  --cp-color-text: var(--text);
  --cp-color-primary: var(--accent);
  --cp-input-height: 28px;
}
```

Some properties default to another one (`follows` in the table): `--cp-button-primary-background` follows
`--cp-color-primary`, so setting the colour restyles the button unless the host sets the button property too.

**No global styles.** No component injects page-wide CSS: the reset the library needs is scoped to its own roots
(each public component's root element carries the `cp-root` class), with the specificity a global reset would have, so
the host's focus ring, `body` font and background and list bullets are untouched. Elements a host renders inside a
library component (the `posologyEditor` slot) sit under `data-cp-slot` and are left out of that reset. Each root sets
its own text colour and font, so it never inherits the host's.

**Dark mode** is opt-in, so existing hosts see no change: put `data-cp-theme="dark"` on a library root or any ancestor
for the built-in dark defaults, or `data-cp-theme="auto"` to follow `prefers-color-scheme`. Properties the host sets
always win over the built-in dark defaults (they live in a private `--cp-dark-*` layer that hosts should not set), so a
host with its own light and dark tokens simply maps them and needs no attribute. The printed prescription stays on
white paper (`--cp-color-paper`) and barcodes stay black on white.

**Target sizes** (WCAG 2.5.8 / 2.5.5): every control is at least 44 x 44 px on a touch screen. Only a fine pointer that
can hover (`@media (hover: hover) and (pointer: fine)`, a mouse or a trackpad) gets compact controls: buttons
`--cp-control-height` (32 px), text inputs and selects `--cp-input-height` (32 px, set it to 28 px for a denser host),
and small controls (close buttons, radios, icon buttons) `--cp-target-size-min` (24 px). When no media query matches,
the safe 44 px (`--cp-target-size-coarse`) applies.

<!-- prettier-ignore-start -->
<!-- theme-tokens:start -->
| Property | Default (light) | Built-in dark default | Used for |
|---|---|---|---|
| `--cp-font-family` | `'Lato', sans-serif` | — | Font of every library text. |
| `--cp-font-family-control` | `'Inter Variable', sans-serif` | — | Font of text inputs, selects and the posology suggestions. |
| `--cp-font-size-root` | `16px` | — | Base font size of each library root. |
| `--cp-font-size-2xs` | `11px` | — | Badges. |
| `--cp-font-size-xs` | `12px` | — | Field captions, RID badge, "more" links. |
| `--cp-font-size-sm` | `13px` | — | Error messages, cheap alternatives, standard dosages, composition. |
| `--cp-font-size-md` | `14px` | — | Body text, labels, inputs, buttons. |
| `--cp-font-size-lg` | `16px` | — | Card and modal titles. |
| `--cp-font-size-xl` | `18px` | — | Printed prescription title. |
| `--cp-control-height` | `32px` | — | Height of buttons under a fine pointer (mouse). |
| `--cp-input-height` | `32px` (follows `--cp-control-height`) | — | Height of text inputs and selects under a fine pointer. |
| `--cp-target-size-min` | `24px` | — | Minimum size of small controls (close buttons, radios, icon buttons) under a fine pointer (WCAG 2.5.8). |
| `--cp-target-size-coarse` | `44px` | — | Size of every control on a touch screen or whenever the pointer is not a fine, hovering one. |
| `--cp-radius-xs` | `4px` | — | Suggestion items, close buttons, RID badge. |
| `--cp-radius-sm` | `5px` | — | Regulatory badges. |
| `--cp-radius-md` | `6px` | — | Inputs, buttons, medication and prescription cards. |
| `--cp-radius-lg` | `8px` | — | Prescription list and printed document. |
| `--cp-radius-xl` | `12px` | — | Modal sections, alerts, certificate form. |
| `--cp-radius-pill` | `999px` | — | Toggle switch and cheap badges. |
| `--cp-color-surface` | `#ffffff` | `#1b1f27` | Cards, modal header and footer, inputs, popups. |
| `--cp-color-surface-sunken` | `#f9fbfe` | `#12151b` | Modal body, expanded card, prescription rows. |
| `--cp-color-surface-accent` | `#eef6fe` | `#1d2a3a` | Search results panel, focused suggestion. |
| `--cp-color-surface-accent-subtle` | `#f2f8fd` | `#18212d` | Collapsible panel headers (cheap alternatives, standard dosages) and their hovered items. |
| `--cp-color-surface-disabled` | `#f5f5f5` | `#2a2f38` | Disabled inputs and buttons. |
| `--cp-color-overlay` | `rgba(8, 75, 131, 0.3)` | `rgba(0, 0, 0, 0.6)` | Backdrop behind the modals. |
| `--cp-color-paper` | `#ffffff` | — | Printed prescription background (stays white in dark mode). |
| `--cp-color-paper-text` | `#000000` | — | Printed prescription text. |
| `--cp-color-text` | `#1d2235` | `#e6e9ef` | Default text, titles, labels. |
| `--cp-color-text-strong` | `#000000` | `#ffffff` | Field values in the medication card. |
| `--cp-color-text-muted` | `#4b6682` | `#a9b8c9` | Field captions in the medication card. |
| `--cp-color-text-subtle` | `#6b6b69` | `#a0a4ab` | Secondary text: empty results, excipients, extra-fields preview, disabled buttons. |
| `--cp-color-placeholder` | `#687583` | `#8b95a1` | Input placeholders. |
| `--cp-color-link` | `#2a6fa8` | `#8cc3f2` | Links and accent text (panel headers). |
| `--cp-color-price` | `#b5470f` | `#ffa36b` | Price in the medication card. |
| `--cp-color-border` | `#e4e4e7` | `#343a45` | Section and list borders, dividers. |
| `--cp-color-border-strong` | `#cad0d5` | `#4b5360` | Input and secondary button borders. |
| `--cp-color-border-accent` | `#dce7f2` | `#2c3a4b` | Medication and prescription card borders, collapsible panels. |
| `--cp-color-border-control` | `#848482` | `#8b95a1` | Radio button ring. |
| `--cp-color-primary` | `#084b83` | `#7ab6ea` | Primary actions, checked controls, focused borders. |
| `--cp-color-on-primary` | `#ffffff` | `#0b1a2b` | Text on the primary colour. |
| `--cp-color-accent` | `#3d87c5` | `#6fa8dc` | Hovered and focused cards, tooltip border, dividers in the expanded card. |
| `--cp-color-accent-soft` | `#add5ff` | `#2c4a6b` | Outlined regulatory badges, composition title. |
| `--cp-color-focus-halo` | `rgba(61, 135, 197, 0.2)` | `rgba(111, 168, 220, 0.35)` | Halo around focused or hovered inputs and controls. |
| `--cp-color-hover-halo` | `rgba(61, 135, 197, 0.3)` | `rgba(111, 168, 220, 0.35)` | Halo around hovered or focused cards. |
| `--cp-color-focus-ring` | `#3d87c5` | `#8cc3f2` | Keyboard focus outline (`:focus-visible`). |
| `--cp-color-critical` | `#c40000` | `#ff7b72` | Errors: messages, invalid borders, required asterisk, delete hover. |
| `--cp-color-critical-surface` | `#fff1f0` | `#3a1d1f` | Error alert background. |
| `--cp-color-critical-soft` | `#ffccc7` | `#5a2a2d` | Error alert border, critical regulatory badges and titles. |
| `--cp-color-caution` | `#a35f00` | — | Caution badges (interactions, delivery conditions) and the interactions title, under white text. |
| `--cp-color-caution-soft` | `#ffda83` | `#4d3d14` | Caution regulatory badges and titles. |
| `--cp-color-ok` | `#1e7e46` | — | Reimbursement badge, cheapest badge, under white text. |
| `--cp-color-ok-strong` | `#237804` | — | Cheap badge, prescription RID badge, under white text. |
| `--cp-color-ok-surface` | `#f6ffed` | `#1b2e1b` | Success alert background. |
| `--cp-color-ok-surface-alt` | `#e5fae5` | `#183222` | Sent prescription row. |
| `--cp-color-ok-soft` | `#b7eb8f` | `#2f5a2f` | Success alert border, ok regulatory badges and titles. |
| `--cp-color-ok-border` | `#008000` | `#3fb873` | Sent prescription row border. |
| `--cp-color-neutral` | `#5f6360` | — | Neutral badges (cold chain, not reimbursed), under white text. |
| `--cp-color-critical-strong` | `#c40000` | — | Critical badges (prescription conditions), under white text. |
| `--cp-color-on-badge` | `#ffffff` | — | Text on the critical, caution, ok and neutral badges. |
| `--cp-shadow-popup` | `0 9px 28px 0 rgba(0, 0, 0, 0.05), 0 6px 16px 0 rgba(0, 0, 0, 0.08), 0 3px 6px 0 rgba(0, 0, 0, 0.12)` | `0 9px 28px 0 rgba(0, 0, 0, 0.4), 0 6px 16px 0 rgba(0, 0, 0, 0.5), 0 3px 6px 0 rgba(0, 0, 0, 0.6)` | Shadow of the posology suggestions and the search results panel. |
| `--cp-shadow-section` | `0 1px 1px 0 rgba(218, 218, 222, 0.25)` | `none` | Shadow of the extra-fields preview. |
| `--cp-button-primary-background` | `#084b83` (follows `--cp-color-primary`) | — | Primary button background and border. |
| `--cp-button-primary-text` | `#ffffff` (follows `--cp-color-on-primary`) | — | Primary button text. |
| `--cp-button-secondary-background` | `#fcfcfd` | `#1b1f27` | Outlined button background. |
| `--cp-button-secondary-text` | `#084b83` (follows `--cp-color-primary`) | — | Outlined button text. |
| `--cp-button-secondary-border` | `#cad0d5` (follows `--cp-color-border-strong`) | — | Outlined button border. |
| `--cp-button-radius` | `6px` (follows `--cp-radius-md`) | — | Button corner radius. |
| `--cp-icon-info` | `#3d87c5` | `#6fa8dc` | Information icons, chevrons, spinner of the search. |
| `--cp-icon-critical` | `#ee1313` | `#ff6b63` | End of commercialisation, narcotic. |
| `--cp-icon-caution` | `#ff5e00` | `#ff8a3d` | Supply problems, orange triangle. |
| `--cp-icon-caution-alt` | `#efac2f` | — | Composition (molecule). |
| `--cp-icon-ok` | `#09853d` | `#3fb873` | Start of commercialisation. |
| `--cp-icon-ok-alt` | `#197437` | `#3fb873` | Generic group (leaf). |
| `--cp-icon-success` | `#52c41a` | — | Success alert. |
| `--cp-icon-error` | `#ff4d4f` | — | Error alert. |
| `--cp-icon-neutral` | `#000000` | `#e6e9ef` | Black triangle, pill bottle, prescription icon, default spinner. |
| `--cp-icon-muted` | `#9ca8b2` | `#8b95a1` | Search magnifier. |
| `--cp-icon-close` | `#4b6682` | `#a9b8c9` | Close cross of the modals. |
| `--cp-icon-action` | `#383a3c` | `#c9ced6` | Edit and delete icons of the prescription rows. |
<!-- theme-tokens:end -->
<!-- prettier-ignore-end -->

## Switzerland (medINDEX) support

Switzerland has **medication search only**. There is no Swiss prescription transmission, no reimbursement or cheaper
alternatives, and no certificate. `PrescriptionModal`, `PrescriptionList`, `PrescriptionPrintModal`, `sendRecipe` and
the certificate functions are for Belgium only. Your application builds its own Swiss prescription form and print
view, as the demo app does in its Switzerland tab.

- **Provider**: `createMedicationProvider({ country: 'ch', client })`, where `client` is a `MedIndexClient` of
  `@icure/medindex-sdk` (see [Configure a medication provider](#configure-a-medication-provider)).
- **One search**: one query searches the product or brand name and the active substance. When the query looks like an
  ATC code or class (`N02`, `N02BE01`, …), it also searches the ATC index. The results are merged, without duplicates.
  Use `searchPlaceholder` to tell the user about it; the library has a translated text for this:

  ```tsx
  import { MedicationSearch, t } from '@icure/cardinal-prescription-be-react'

  export const SwissSearch = () => (
    <MedicationSearch
      medicationProvider={chProvider}
      onAddPrescription={onAddChMedication}
      disableInputEventsTracking={false}
      searchPlaceholder={t('medication.search.unifiedLabel')}
    />
  )
  ```

- **Regulatory information**: price (summary), Swissmedic category, narcotic, cold chain, composition and
  interactions (detail), GTIN and generic group (expanded panel).
- **Your own flow**: use [`MedicationCard` and `Button`](#medicationcard-and-button) to show a medicine outside of
  the search, for example in a list of drafts.

For a complete example, see [`SwitzerlandTab.tsx`](https://github.com/icure/cardinal-prescription-react/blob/main/packages/demo-app/src/tabs/SwitzerlandTab.tsx) in the demo app.

## Run the demo

You need Node.js 20.19 or later (or 22.12 or later) and Yarn 4.

```bash
git clone https://github.com/icure/cardinal-prescription-react.git
cd cardinal-prescription-react
yarn install
yarn build
cp packages/demo-app/.env.example packages/demo-app/.env.local
```

Write your own values in `packages/demo-app/.env.local`, then start the demo:

```bash
yarn start
```

The demo has a Belgium tab and a Switzerland tab. The [demo documentation](https://github.com/icure/cardinal-prescription-react/blob/main/packages/demo-app/README.md) explains each setting. The demo uses the built library, so run `yarn build` again after you change the library.

### Medicines to test with

These Belgian medicines show special cases:

| Case                                        | Medicines                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Commercialization or supply problems        | `Polydexa 10 mg/ml`, `Crestor`, `Cisplatine Teva 1 mg/ml inf. sol. (conc.) i.v. vial 50 ml` |
| Future commercialization                    | `Kaftrio`, `Increlex`                                                                       |
| Narcotic, specially regulated               | `Ultiva`, `Rapifen`                                                                         |
| Additional monitoring (black triangle), RMA | `Increlex`                                                                                  |

For Belgium, a medication card can show: the price and the reimbursement, the conditions of delivery and of
prescription, the black triangle, the RMA link, the specially regulated status, supply problems, the start and the end
of commercialization, the VMP group, and the links to the leaflet and the SPC.

## Before going to production

- **Certification**: you need to pass the SAM and Recip-e certification to use this library in production in Belgium. See the [SAM documentation](https://www.samportal.be/nl/sam/documentation).
- **iCure address**: the demo app and the tests of this repository use `https://nightly.icure.cloud`, where the SAM v2 endpoints of `@icure/cardinal-be-sam-sdk` are available. Ask iCure which address to use in production.
- **Freehealth Connector (FHC) address**: use `https://fhcacc.icure.cloud` with an acceptance certificate, and `https://fhcprd.icure.cloud` with a production certificate.
- **Vendor details**: replace the test `vendor` and `samPackage` values from the demo with your own.

## Changelog

### 0.3.0

- **Send with your own connector credentials**: `sendRecipe` and `verifyCertificateWithSts` accept
  `ConnectorCredentials` (or a function that returns them) in place of the password. See
  [Send with your own connector credentials](#send-with-your-own-connector-credentials).
- **Dates**: the `expirationDate` is now the "executable until" date, with a limit of one year minus one day. See
  [Dates](#dates).
- **`TokenStore`**: `get` resolves to `undefined` when it finds nothing. `sendRecipe` takes the store as its last
  argument, and needs it only with a password.

### 0.2.0: theming, accessibility, posology editor

- **No global reset**: the components no longer inject a page-wide `createGlobalStyle`; the reset is scoped to the
  library's own roots. Hosts that relied on the library's global reset (Lato 16 px on `body`, no list bullets, no focus
  outline on the whole page) now keep their own page styles.
- **Theming**: every value reads a `--cp-*` custom property (see [Theming](#theming)); opt-in dark mode with
  `data-cp-theme="dark" | "auto"`; 44 px controls on touch screens.
- **Accessibility (WCAG 2.2 AA, axe)**: named close, edit, delete and expand buttons; the modal is a labelled
  `dialog`; the posology field is an ARIA combobox with a `listbox` of `option`s (no more `role="listbox"` on the form
  body); the extra-fields switch is labelled; radios are keyboard-focusable; required asterisks are hidden from
  screen readers; field errors are linked with `aria-describedby`; text and badge colours meet 4.5:1 (some default
  colours changed slightly, e.g. links `#2a6fa8`, badges, price, error red `#c40000`).
- **`posologyEditor` slot** on `PrescriptionModal`: see [Custom posology editor](#custom-posology-editor-posologyeditor).
- **Dependencies**: `@icure/be-fhc-lite-api` is now a range (`^0.6.16`), `@icure/medication-sdk` `^0.0.25`,
  `styled-components` `^6.5.3`, `uuid` `^11.1.1`. Importing the library no longer opens the `certificate-store`
  IndexedDB database (it is opened on first use).

### Since 0.1.0: Swiss (medINDEX) medication search

- **Country-configurable medication provider**: `MedicationSearch` now takes a `medicationProvider` prop (a
  `MedicationProvider`, see [Configure a medication provider](#configure-a-medication-provider)) instead of a raw
  `sdk`/`deliveryEnvironment` pair. Build one with `createMedicationProvider({ country: 'be' | 'ch', ... })`.
- **`MedIndexMedicationProvider`**: a `MedicationProvider` backed by `@icure/medindex-sdk`, with a unified
  name/substance/ATC search. See [Switzerland (medINDEX) support](#switzerland-medindex-support).
- **Country-blind regulatory badge registry** (`registerRegulatoryBadge`/`getRegulatoryBadges`): the `be` and `ch`
  badge sets both register themselves as a side effect of importing the library.
- **`MedicationCard` and `Button`** are now exported, for host apps that build their own country-specific flow around
  a `MedicationProvider` (as the Swiss demo tab does).
- This is additive to Belgium: `PrescriptionModal`, `PrescriptionList`, `PrescriptionPrintModal`, `sendRecipe` and
  certificate management remain Belgium-only.

### 0.1.0: breaking changes and new features

New features (parity with the Angular library):

- **Grouped medication search**: results are grouped by product (AMP) with nested packaging cards, powered by a lazy,
  k-way-merged medication loader.
- **Cheap alternatives**: when a non-cheap medication is picked, cheaper substitutes are offered in the prescription
  modal and can be swapped in.
- **Standard dosages**: SAM standard dosages for the medication's VMP group, filtered by a patient context
  (`standardDosageContext`), suggested in the modal.
- **Structured posology**: free-text dosage is parsed into FHC `regimen` (`RegimenItem[]`) in addition to
  `instructionForPatient`.
- **STS token caching**: the keystore uuid is cached in a `TokenStore` and reused instead of being re-uploaded on
  every send.

Breaking changes:

- SAM integration moved from `@icure/api` to **`@icure/cardinal-be-sam-sdk`**; component `sdk` props are now typed
  `SamV2Api`.
- `MedicationSearch` `onAddPrescription` now receives `(medication, cheapAlternatives)`.
- `PrescriptionModal` requires a new prop, `sdk`, and takes the optional `alternativeCheapMedications` and
  `standardDosageContext`.
- `sendRecipe` / `verifyCertificateWithSts` / `validateDecryptedCertificate` take a `cache: TokenStore` argument
  (create one with `createIndexedDbTokenStore()`); `verifyCertificateWithSts` no longer takes a keystore
  `ArrayBuffer`.
- `CertificateValidationResultType` is trimmed to `{ status, error? }`.
- `MedicationType.standardDosage` was removed (standard dosages now travel via
  `MedicationType.vmpGroup.standardDosage`); `findMedicationsByLabel` returns the SDK's `PaginatedListIterator<T>`.
- Internal types and translation dictionaries are no longer exported, only the documented public surface is.

## Related projects

- [cardinal-prescription-angular](https://github.com/icure/cardinal-prescription-angular): the Angular version
- [cardinal-prescription-svelte](https://github.com/icure/cardinal-prescription-svelte): the Svelte version
- [freehealth-connector](https://github.com/icure/freehealth-connector): the connector to the Belgian eHealth platform

## Help

- [Cardinal documentation](https://docs.icure.com/)
- [Discord community](https://discord.gg/eJzV864ahA)
- Bugs: [open an issue](https://github.com/icure/cardinal-prescription-react/issues)
- Other questions: [contact@icure.com](mailto:contact@icure.com)

## License

MIT
