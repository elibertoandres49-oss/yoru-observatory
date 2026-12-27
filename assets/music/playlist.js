/* 窝内歌单 / NEST RADIO playlist
   ------------------------------------------------------------------
   想换成自己的歌：把音频文件丢进 assets/music/（mp3 / m4a / ogg 都行），
   然后在下面 tracks 里登记一行 { title, artist, src } 即可，顺序就是播放顺序。
   音频只从本站加载，不上传任何地方。 */
window.QISH_MUSIC = {
  version: "qish-music-v1",
  note: "示例曲：三首 AI 生成的纯器乐，用来把播放器撑起来，随时可以换掉。",
  tracks: [
    {
      title: "窗边的晚自习",
      artist: "NEST RADIO · 示例曲",
      src: "./assets/music/track-01.m4a"
    },
    {
      title: "翻页的午后",
      artist: "NEST RADIO · 示例曲",
      src: "./assets/music/track-02.m4a"
    },
    {
      title: "星屑与八音盒",
      artist: "NEST RADIO · 示例曲",
      src: "./assets/music/track-03.m4a"
    }
  ]
};
