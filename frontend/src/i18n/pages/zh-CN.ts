// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { MAIL, type Pages } from './types'

const pages: Pages = {
  nav: { about: '关于', privacy: '隐私政策', terms: '使用条款', map: '卫星地图', stats: '统计' },
  about: {
    title: '关于',
    blocks: [
      {
        p: 'SpaceFlyover 是免费的 3D 宇宙地图。你可以实时看卫星绕着地球转，再一路缩小到太阳系、银河系和整个可观测宇宙。',
      },
      {
        p: 'SpaceFlyover 是[台湾仪表板](https://dashboard.tw)团队的延伸应用，也是台湾仪表板的姐妹网站。由[云际科技工作室](https://cloudxact.com/)制作和维护。本站跟任何政府机关或航天机构都没有关系。',
      },
      {
        site: {
          label: '姐妹网站',
          name: '台湾仪表板',
          desc: '把台湾的政府开放数据整理成图表和地图。',
          href: 'https://dashboard.tw',
        },
      },
      { h: '常见问题' },
      {
        dl: [
          [
            '为什么暂停后换了尺度，时间又开始走？',
            '每个尺度有自己的时钟。换到新的尺度时，会从现在重新开始播放。如果设备开启了“减少动态效果”，换尺度后会先暂停。',
          ],
          [
            '为什么每个尺度的时间速度不一样？',
            '不同尺度的天体，动起来需要的时间差很多。行星绕太阳一圈要几个月到一百多年。恒星在天空中的位置要几千年才看得出变化。星系的移动要用百万年来算。每个尺度用不同的速度，画面上才看得到东西在动。',
          ],
        ],
      },
      { h: '联系我们' },
      { p: '有问题、想指正数据错误或是媒体采访，都欢迎来信。' },
      { mail: MAIL },
      { h: '源代码' },
      {
        p: '代码以 AGPL-3.0 许可公开在 [GitHub](https://github.com/SpaceFlyover/SpaceFlyover)。问题可以到 [GitHub Issues](https://github.com/SpaceFlyover/SpaceFlyover/issues) 或 [Discord](https://discord.gg/gU5gndueZH) 反馈，修改请提交 Pull Request。',
      },
      { h: '数据来源' },
      {
        dl: [
          ['卫星轨道', 'CelesTrak。太空碎片来自美国太空司令部，经 Space-Track.org 取得。'],
          ['地球影像', 'NASA。'],
          ['恒星', 'HYG Database v4.1，David Nash，CC BY-SA 4.0。星座连线来自 d3-celestial。'],
          ['系外行星', 'NASA 系外行星数据库。'],
          ['脉冲星', 'ATNF 脉冲星表 v2.6，Manchester 等人 2005。'],
          ['磁星', 'McGill 磁星表，Olausen 与 Kaspi 2014。'],
          ['球状星团', 'Harris 1996，2010 年版。'],
          ['恒星数值', 'SIMBAD，法国斯特拉斯堡天文数据中心。视差来自 ESA Gaia DR3。'],
          ['星系与宇宙结构', '2MASS 红移巡天、Cosmicflows-4、DESI DR1、Quaia、WMAP。'],
          ['照片', 'NASA、ESA、哈勃与韦布空间望远镜等。每张照片下方附作者和原始页面链接。'],
          ['Starlink 模型', 'Malacodart，CC BY 4.0。'],
        ],
      },
    ],
  },
  privacy: {
    title: '隐私政策',
    updated: '制定日期：2026 年 12 月 14 日',
    blocks: [
      {
        p: 'SpaceFlyover 由[云际科技工作室](https://cloudxact.com/)运营。这份政策说明本站会处理哪些数据。',
      },
      { h: '不需要账号' },
      { p: '浏览本站不需要注册或登录。本站不会要求你提供姓名、邮箱或其他个人信息。' },
      { h: '存在你设备上的设置' },
      {
        p: '本站用浏览器的存储空间记住你的显示设置，例如深色模式、字号、图层和卫星大小。这些设置只存在你的设备上，不会传回本站。清除浏览器数据就会删除。',
      },
      { p: '本站没有广告。' },
      { h: '流量统计' },
      {
        p: '本站用 Google Analytics 和 Cloudflare Web Analytics 统计浏览次数、来源和使用的设备。Google Analytics 会在你的浏览器存放 Cookie。统计结果不会用来识别你是谁。',
      },
      {
        p: '页脚的浏览人次和在线人数由本站自己计算。浏览器会存一组随机代码，不含个人信息。',
      },
      {
        p: '不想被 Google Analytics 统计，可以安装 [Google Analytics 停用插件](https://tools.google.com/dlpage/gaoptout)，或在浏览器屏蔽 Cookie。',
      },
      { h: '访问日志' },
      {
        p: '你访问本站时，服务器和 Cloudflare 会记录 IP 地址、浏览器信息、网址和时间。这些日志只用来让网站正常运行和阻挡攻击，不会用来识别你是谁。',
      },
      { h: '第三方服务' },
      {
        ul: [
          'Cloudflare：网络传输、防护和流量统计。',
          'Google Analytics：流量统计。',
          '网站服务器：存放网站和数据。',
        ],
      },
      { p: '这些服务的服务器可能位于你所在地区以外的地方。' },
      { h: '外部链接' },
      { p: '本站链接到其他网站时，适用那些网站的隐私政策。' },
      { h: '政策修改' },
      { p: '本政策修改时，会在这一页公告并更新日期。' },
      { h: '联系我们' },
      { mail: MAIL },
    ],
  },
  terms: {
    title: '使用条款',
    updated: '制定日期：2026 年 12 月 14 日',
    blocks: [
      {
        p: 'SpaceFlyover 由[云际科技工作室](https://cloudxact.com/)运营。使用本站前，请先阅读这份条款。',
      },
      { h: '服务内容' },
      { p: 'SpaceFlyover 是免费的 3D 宇宙地图，显示卫星、行星、恒星和星系。' },
      { h: '数据准确性' },
      {
        ul: [
          '卫星位置是根据公开的轨道数据推算的，可能和实际位置有误差。',
          '天体的位置、距离和大小参考公开的科学数据。部分画面为了看得清楚，有放大或简化。',
          '本站数据仅供参考。请不要用于导航、飞行、航天任务或跟安全有关的用途。',
        ],
      },
      { h: '截图与录屏' },
      {
        p: '欢迎截图或录屏分享。请保留画面上的 SpaceFlyover 标志和数据来源。商业使用请先来信。',
      },
      { h: '数据与图片的授权' },
      {
        p: '各项数据和图片的版权属于原作者。来源列在“关于”页和网站画面上。转用时请遵守原作者的授权条件。',
      },
      { h: '代码授权' },
      { p: '本站的代码采用 AGPL-3.0 许可证。' },
      { h: '使用规范' },
      { ul: ['不要用程序大量抓取本站，影响其他人使用。', '不要攻击或干扰本站运行。'] },
      { h: '免责声明' },
      {
        p: '本站按现状提供，不保证随时可以使用或没有错误。因为使用本站造成的损失，本站不负赔偿责任。法律另有规定的，依法律规定。',
      },
      { h: '条款修改' },
      { p: '本条款修改时，会在这一页公告并更新日期。修改后继续使用本站，就代表你同意新的条款。' },
      { h: '适用法律' },
      { p: '本条款适用台湾的法律。' },
      { h: '联系我们' },
      { mail: MAIL },
    ],
  },
}

export default pages
