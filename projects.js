const portfolioProjects = [
  {
    id: 'shiji',
    label: '交互设计 · Web 应用',
    title: '食迹',
    description: '<span class="phrase">沿着西湖找好店，</span><span class="phrase">把吃过的每一餐留在地图上。</span>',
    artwork: `
      <div class="lake-view"></div>
      <img class="phone lake-phone" src="assets/shiji/chosen.png" width="780" height="1688" alt="">
      <div class="dish-art noodles"></div>
      <div class="dish-art buns"></div>
    `
  },
  {
    id: 'bounce',
    label: '交互设计',
    title: '蹦动 BOUNCE',
    description: '<span class="phrase">用每一次训练，</span><span class="phrase">搭建自己的健身房。</span>',
    artwork: `
      <div class="rings"></div>
      <svg class="sprints" aria-hidden="true" viewBox="0 0 200 154" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M63 67L6 74M53 83L25 88M60 97L9 111" stroke="#191919" stroke-width="4"/>
        <path d="M66 6Q67 24 84 28Q66 29 60 49Q60 30 43 27Q62 24 66 6Z" fill="#fff" stroke="#191919" stroke-width="3"/>
        <path d="M96 9l-4 10 5 -2 -2 10 10 -15 -5 1 4 -8Z" fill="#191919"/>
      </svg>
      <img class="phone gym" src="assets/bounce/gym.png" width="390" height="844" fetchpriority="high" alt="">
      <img class="phone discover" src="assets/bounce/discover.png" width="390" height="844" fetchpriority="high" alt="">
      <img class="runner" src="assets/bounce/runner.png" width="1254" height="1254" alt="">
    `
  },
  {
    id: 'movie',
    compact: true,
    label: '产品体验',
    title: '电影盒子',
    description: '<span class="phrase">从朋友的一句推荐，</span><span class="phrase">找到下一部想看的电影。</span>',
    artwork: `
      <div class="film-type">MOVIE<br>BOX</div>
      <img class="phone detail" src="assets/movie/detail.webp" loading="lazy" alt="">
      <img class="phone feed" src="assets/movie/feed.webp" loading="lazy" alt="">
    `
  },
  {
    id: 'icons',
    compact: true,
    label: '视觉系统',
    title: '未来家居图标',
    description: '用一组线性图标，描述家里正在发生的事。',
    artwork: `
      <div class="tiles">
        ${[10, 3, 2, 8, 1, 5].map(number =>
          `<img src="assets/icons/TJ-${number}.png" width="512" height="512" loading="lazy" alt="">`
        ).join('')}
      </div>
    `
  }
];
