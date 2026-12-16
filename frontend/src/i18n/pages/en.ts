// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { MAIL, type Pages } from './types'

const pages: Pages = {
  nav: {
    about: 'About',
    privacy: 'Privacy',
    terms: 'Terms',
    map: 'Satellite map',
    stats: 'Statistics',
  },
  about: {
    title: 'About',
    blocks: [
      {
        p: 'SpaceFlyover is a free 3D map of space. Watch satellites circle Earth in real time, then zoom out to the Solar System, the Milky Way and the whole observable universe.',
      },
      {
        p: 'SpaceFlyover is an extension of the [Taiwan Dashboard](https://dashboard.tw) team and a sister site of Taiwan Dashboard. It is made and run by [CLOUDXACT STUDIO](https://cloudxact.com/). It is not affiliated with any government or space agency.',
      },
      {
        site: {
          label: 'Sister site',
          name: 'Taiwan Dashboard',
          desc: 'Taiwan’s open government data as charts and maps.',
          href: 'https://dashboard.tw',
        },
      },
      { h: 'FAQ' },
      {
        dl: [
          [
            'Why does time start again when I switch scales after pausing?',
            'Each scale has its own clock. When you switch to a new scale, it starts playing from now. If reduced motion is turned on in your device settings, the new scale starts paused.',
          ],
          [
            'Why does time run at a different speed in each scale?',
            'Objects at each scale move over very different time spans. Planets take months to over a century to orbit the Sun. Stars take thousands of years to visibly shift in the sky. Galaxies move over millions of years. Each scale uses its own speed so you can see things move.',
          ],
        ],
      },
      { h: 'Get in touch' },
      { p: 'Questions, data corrections and press requests are all welcome by email.' },
      { mail: MAIL },
      { h: 'Source code' },
      {
        p: 'The code is open source under AGPL-3.0 on [GitHub](https://github.com/SpaceFlyover/SpaceFlyover). Report problems on [GitHub Issues](https://github.com/SpaceFlyover/SpaceFlyover/issues) or [Discord](https://discord.gg/gU5gndueZH), and send changes as a pull request.',
      },
      { h: 'Data sources' },
      {
        dl: [
          ['Satellite orbits', 'CelesTrak. Debris from USSPACECOM via Space-Track.org.'],
          ['Earth imagery', 'NASA.'],
          [
            'Stars',
            'HYG Database v4.1 by David Nash, CC BY-SA 4.0. Constellation lines from d3-celestial.',
          ],
          ['Exoplanets', 'NASA Exoplanet Archive.'],
          ['Pulsars', 'ATNF Pulsar Catalogue v2.6, Manchester et al. 2005.'],
          ['Magnetars', 'McGill Online Magnetar Catalog, Olausen & Kaspi 2014.'],
          ['Globular clusters', 'Harris 1996, 2010 edition.'],
          ['Star data', 'SIMBAD, CDS Strasbourg. Parallaxes from ESA Gaia DR3.'],
          [
            'Galaxies and cosmic structure',
            '2MASS Redshift Survey, Cosmicflows-4, DESI DR1, Quaia, WMAP.',
          ],
          [
            'Photos',
            'NASA, ESA, the Hubble and Webb space telescopes and others. Each photo shows its credit with a link to the source page.',
          ],
          ['Starlink model', 'Malacodart, CC BY 4.0.'],
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Effective December 14, 2026',
    blocks: [
      {
        p: 'SpaceFlyover is run by [CLOUDXACT STUDIO](https://cloudxact.com/). This policy explains what data the site handles.',
      },
      { h: 'No account needed' },
      {
        p: 'You can use the site without signing up or logging in. We never ask for your name, email or other personal details.',
      },
      { h: 'Settings on your device' },
      {
        p: 'The site uses your browser storage to remember display settings, such as dark mode, text size, layers and satellite size. They stay on your device and are never sent to us. Clearing your browser data removes them.',
      },
      { p: 'There are no ads.' },
      { h: 'Traffic statistics' },
      {
        p: 'We use Google Analytics and Cloudflare Web Analytics to count visits, where they come from and which devices are used. Google Analytics stores cookies in your browser. The statistics are not used to identify you.',
      },
      {
        p: 'The visit and online counts in the footer are counted by the site itself. Your browser keeps a random code that contains no personal details.',
      },
      {
        p: 'To opt out of Google Analytics, install the [Google Analytics Opt-out Browser Add-on](https://tools.google.com/dlpage/gaoptout) or block cookies in your browser.',
      },
      { h: 'Server logs' },
      {
        p: 'When you visit, our server and Cloudflare log your IP address, browser details, the page and the time. These logs are only used to keep the site running and block attacks. They are not used to identify you.',
      },
      { h: 'Third-party services' },
      {
        ul: [
          'Cloudflare: network delivery, protection and traffic statistics.',
          'Google Analytics: traffic statistics.',
          'Web host: stores the site and its data.',
        ],
      },
      { p: 'Their servers may be located outside your country.' },
      { h: 'Links to other sites' },
      { p: 'Other sites we link to have their own privacy policies.' },
      { h: 'Changes' },
      { p: 'When this policy changes, we update this page and its date.' },
      { h: 'Contact' },
      { mail: MAIL },
    ],
  },
  terms: {
    title: 'Terms of Use',
    updated: 'Effective December 14, 2026',
    blocks: [
      {
        p: 'SpaceFlyover is run by [CLOUDXACT STUDIO](https://cloudxact.com/). Please read these terms before using the site.',
      },
      { h: 'The service' },
      { p: 'SpaceFlyover is a free 3D map of satellites, planets, stars and galaxies.' },
      { h: 'Accuracy' },
      {
        ul: [
          'Satellite positions are calculated from public orbit data and may differ from where they really are.',
          'Positions, distances and sizes of objects come from public scientific data. Some views are enlarged or simplified so they are easier to see.',
          'Use the data for reference only. Do not use it for navigation, flight, space operations or anything safety-related.',
        ],
      },
      { h: 'Screenshots and recordings' },
      {
        p: 'You are welcome to share screenshots and recordings. Please keep the SpaceFlyover logo and data credits visible. For commercial use, email us first.',
      },
      { h: 'Data and image licenses' },
      {
        p: 'Data and images belong to their original authors. Sources are listed on the About page and on screen. Follow each author’s license when you reuse them.',
      },
      { h: 'Source code license' },
      { p: 'The site’s source code is licensed under AGPL-3.0.' },
      { h: 'Acceptable use' },
      {
        ul: [
          'Do not scrape the site in bulk or in ways that slow it down for others.',
          'Do not attack or interfere with the site.',
        ],
      },
      { h: 'Disclaimer' },
      {
        p: 'The site is provided as is. We do not promise it will always be available or error-free. We are not liable for losses from using the site, except where the law says otherwise.',
      },
      { h: 'Changes' },
      {
        p: 'When these terms change, we update this page and its date. Using the site after a change means you accept the new terms.',
      },
      { h: 'Governing law' },
      { p: 'These terms are governed by the laws of Taiwan.' },
      { h: 'Contact' },
      { mail: MAIL },
    ],
  },
}

export default pages
