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

> [!NOTE]
> Belgium has the complete flow, from search to sending with Recip-e. Switzerland has medication search only.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [Quick start](#quick-start)
- [Components](#components)
- [Functions](#functions)
- [Theming](#theming)
- [Run the demo](#run-the-demo)
- [Before going to production](#before-going-to-production)
- [Development](#development)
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

- React 18 or 19

For Belgium:

- An iCure account for a healthcare professional, to access SAM. In the [Cockpit](https://cockpit.icure.dev), [create the healthcare professional](https://docs.icure.com/cockpit/how-to/how-to-manage-hcp#creating-an-hcp), then [generate an authentication token](https://docs.icure.com/cockpit/how-to/how-to-manage-hcp#generating-an-authentication-token).
- A valid eHealth certificate (acceptance or production), to send prescriptions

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

For the complete flow (certificate, search, prescription, sending and printing), see [`BelgiumTab.tsx`](packages/demo-app/src/tabs/BelgiumTab.tsx) in the demo app.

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

One search covers product names, active substances and ATC codes. For more, see [`SwitzerlandTab.tsx`](packages/demo-app/src/tabs/SwitzerlandTab.tsx) in the demo app.

## Components

| Component                 | Purpose                                              | Country              |
| ------------------------- | ---------------------------------------------------- | -------------------- |
| `PractitionerCertificate` | Uploads, unlocks and checks the eHealth certificate  | Belgium              |
| `MedicationSearch`        | Searches for medicines                               | Belgium, Switzerland |
| `PrescriptionModal`       | Creates or modifies a prescription                   | Belgium              |
| `PrescriptionList`        | Lists the prescriptions, with send and print buttons | Belgium              |
| `PrescriptionPrintModal`  | Shows a printable version                            | Belgium              |
| `MedicationCard`          | Shows one medicine with its regulatory information   | Belgium, Switzerland |

For examples of each component, see the [package documentation](packages/cardinal-prescription-be-react/README.md#available-components-and-how-to-use-them).

## Functions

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

For examples of each function, see the [package documentation](packages/cardinal-prescription-be-react/README.md#available-apis).

## Theming

Change the look with CSS properties that start with `--cp-`:

```css
:root {
  --cp-color-primary: #084b83;
  --cp-font-family: 'Lato', sans-serif;
}
```

For dark mode, add `data-cp-theme="dark"` to a parent element, or `data-cp-theme="auto"` to follow the user's system.

You can also replace the posology field with your own editor. See [all theme properties](packages/cardinal-prescription-be-react/README.md#theming) and the [custom posology editor](packages/cardinal-prescription-be-react/README.md#custom-posology-editor-posologyeditor).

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

The demo has a Belgium tab and a Switzerland tab. The [demo documentation](packages/demo-app/README.md) explains each setting.

### Medicines to test with

These Belgian medicines show special cases:

| Case                                        | Medicines                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Commercialization or supply problems        | `Polydexa 10 mg/ml`, `Crestor`, `Cisplatine Teva 1 mg/ml inf. sol. (conc.) i.v. vial 50 ml` |
| Future commercialization                    | `Kaftrio`, `Increlex`                                                                       |
| Narcotic, specially regulated               | `Ultiva`, `Rapifen`                                                                         |
| Additional monitoring (black triangle), RMA | `Increlex`                                                                                  |

## Before going to production

- **Certification**: you need to pass the SAM and Recip-e certification to use this library in production in Belgium. See the [SAM documentation](https://www.samportal.be/nl/sam/documentation).
- **iCure address**: the demo app and the tests of this repository use `https://nightly.icure.cloud`, where the SAM v2 endpoints of `@icure/cardinal-be-sam-sdk` are available. Ask iCure which address to use in production.
- **Freehealth Connector (FHC) address**: use `https://fhcacc.icure.cloud` with an acceptance certificate, and `https://fhcprd.icure.cloud` with a production certificate.
- **Vendor details**: replace the test `vendor` and `samPackage` values from the demo with your own.

## Development

| Command                 | What it does                                                      |
| ----------------------- | ----------------------------------------------------------------- |
| `yarn build`            | Builds the library                                                |
| `yarn test`             | Runs the unit tests                                               |
| `yarn test:e2e:harness` | Runs the browser tests that work offline (run `yarn build` first) |
| `yarn lint`             | Checks the code                                                   |
| `yarn format`           | Formats the code                                                  |

The demo uses the built library, so run `yarn build` after you change the library. See [TESTING.md](TESTING.md) for more about the tests.

To publish a new version, change `version` in `packages/cardinal-prescription-be-react/package.json`, then run:

```bash
yarn build
cd packages/cardinal-prescription-be-react
npm publish
```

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
