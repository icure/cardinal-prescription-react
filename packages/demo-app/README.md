# Cardinal Prescription React: demo app

A Vite and React application that shows the [`@icure/cardinal-prescription-be-react`](../cardinal-prescription-be-react/README.md) library in use.

> [!NOTE]
> This package is not published. For the components and functions of the library, see the [package documentation](../cardinal-prescription-be-react/README.md).

## Contents

- [What the demo shows](#what-the-demo-shows)
- [Requirements](#requirements)
- [Setup](#setup)
- [Run the demo](#run-the-demo)
- [Change the library](#change-the-library)
- [Build](#build)
- [Browser tests](#browser-tests)

## What the demo shows

The demo has two tabs:

| Tab         | What it shows                                                                                        | Main file                                           |
| ----------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Belgium     | The complete flow: certificate, SAM medication search, prescription, sending to Recip-e and printing | [`BelgiumTab.tsx`](src/tabs/BelgiumTab.tsx)         |
| Switzerland | The medINDEX medication search, with a prescription form, a list of drafts and a print view          | [`SwitzerlandTab.tsx`](src/tabs/SwitzerlandTab.tsx) |

In the Belgium tab, the medication search appears only when the certificate is valid.

The library has medication search only for Switzerland. The Swiss prescription form, the list of drafts and the print view are part of this demo (in [`src/tabs/switzerland`](src/tabs/switzerland)), not of the library. See [Switzerland (medINDEX) support](../cardinal-prescription-be-react/README.md#switzerland-medindex-support).

## Requirements

- Node.js 20.19 or later (or 22.12 or later) and Yarn 4

For the Belgium tab:

- An iCure account for a healthcare professional, to access SAM. In the [Cockpit](https://cockpit.icure.dev), [create the healthcare professional](https://docs.icure.com/cockpit/how-to/how-to-manage-hcp#creating-an-hcp), then [generate an authentication token](https://docs.icure.com/cockpit/how-to/how-to-manage-hcp#generating-an-authentication-token).
- A valid eHealth acceptance certificate, to check the certificate and send prescriptions

For the Switzerland tab:

- A medINDEX server that the browser can reach. It needs no account or certificate.

## Setup

Run these commands in the root folder of the repository:

```bash
yarn install
yarn build
cp packages/demo-app/.env.example packages/demo-app/.env.local
```

Then write your own values in `packages/demo-app/.env.local`. Git ignores this file.

| Variable                 | Tab         | Required | Value                                                                                       |
| ------------------------ | ----------- | -------- | ------------------------------------------------------------------------------------------- |
| `VITE_ICURE_USERNAME`    | Belgium     | Yes      | The email address of the healthcare professional                                            |
| `VITE_ICURE_PASSWORD`    | Belgium     | Yes      | The authentication token of the healthcare professional                                     |
| `VITE_ICURE_URL`         | Belgium     | No       | The iCure address for SAM. Default: `https://nightly.icure.cloud`                           |
| `VITE_FHC_URL`           | Belgium     | No       | The Freehealth Connector address, to send to Recip-e. Default: `https://fhcacc.icure.cloud` |
| `VITE_CARDINAL_LANGUAGE` | Both        | No       | The language: `fr`, `nl`, `de` or `en`. Default: `fr`                                       |
| `VITE_MEDINDEX_URL`      | Switzerland | No       | The address of the medINDEX server. Default: `http://localhost:8080/rest/v2/medindex`       |

The demo does not start without `VITE_ICURE_USERNAME` and `VITE_ICURE_PASSWORD`, even if you use only the Switzerland tab.

The prescriber, the patient, the `vendor` and the `samPackage` are test values written in [`BelgiumTab.tsx`](src/tabs/BelgiumTab.tsx). The SSIN and the NIHII number of the prescriber must match your certificate, so change them there.

## Run the demo

Run this command in the root folder of the repository:

```bash
yarn start
```

The demo opens in your browser at `http://localhost:3000`.

## Change the library

The demo uses the built library (`packages/cardinal-prescription-be-react/dist`), not its source. After you change the library, build it again:

```bash
yarn build
```

Or build it each time a file changes, in a second terminal:

```bash
yarn workspace @icure/cardinal-prescription-be-react dev
```

## Build

This command checks the types and builds the demo:

```bash
yarn workspace demo-app build
```

## Browser tests

The Playwright tests are in the [`e2e`](../../e2e) folder at the root of the repository. They use this demo, so build the library first (`yarn build`).

| Command                 | What it tests                                                                                   | What it needs                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `yarn test:e2e`         | The Belgium tab, with the same tests as the Angular version, and the Switzerland tab (`e2e/ch`) | The values in `.env.local`, a test certificate, and a medINDEX server for `e2e/ch` |
| `yarn test:e2e:harness` | Each component alone in [`harness.html`](harness.html): styles, accessibility and theming       | Nothing: no server, no account                                                     |

The Belgium tests that send and print use the real Recip-e acceptance environment. See [TESTING.md](../../TESTING.md) for more about the tests.
