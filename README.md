# 变调猜词

[在线版](https://szdytom.github.io/guess-words/) · [本地推理版](https://szdytom.github.io/guess-words/local.html)。输入两条中文提示，查看最多三对双字词和拼音。每个位置的两个字都同音异调，每条提示都会排除含有本条提示用字的答案。

在线版提交后将两条提示发送给 Cloudflare Workers AI 的 Qwen3-Embedding-0.6B，Worker 使用 INT8 中心化索引计算候选。每条提示限 100 个 UTF-16 代码单元。边缘节点按有序提示对的摘要缓存候选结果，最长 24 小时。未命中的请求每个节点每个 IP 每分钟限 20 次。若网络无法连接 workers.dev，可使用本地推理版。

在线版按页面加载与请求统计用量、缓存命中、状态码和服务耗时。成功猜词后，默认可能记录两条提示用于改进效果，保留三个月。提交前勾选「不记录提示内容」即可关闭。遥测不写入 IP、用户标识、答案或提示摘要。启用 DNT 或 GPC 时跳过页面计数及提示记录。本地版不接入遥测。

## [反向挑战](https://szdytom.github.io/guess-words/challenge.html)

看目标词对，给 AI 尽可能短的提示。两词须按顺序同时命中唯一第一名。可留空一侧，每侧最多 100 个 Unicode 码点，空白、符号也计分。每条提示都须避开对应词语中的两个字。每日题按北京时间零点更新，也可以随机换题。「一字千金」从 217 道已验证有一字解的题中出题。模型更新可能影响判定。

每题最佳字数只存当前浏览器，分享时包含题号、词对和已有最佳字数，不包含提示。在线版的提示记录选项同样适用于挑战模式。

## 本地推理版

网页复用 solve.py 默认 center 模式的 Q8_0 权重和词条向量。先归一化词条向量，减去均值后再次归一化。center.bin 首行是均值，后续 9,644 行是处理后的词条，每行有 1,024 个小端 float32。浏览器对查询做相同处理，再按两侧余弦相似度之和排序。不同推理运行库可能产生排名差异。

打开页面自动预加载，首次共约 690 MB，推荐电脑浏览器。计算在浏览器本地完成。本地预览可在仓库目录运行 python3 -m http.server 8000 后打开 http://localhost:8000/local.html 。

## 资源

- [Qwen3-Embedding-0.6B-GGUF](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B-GGUF) 的 Q8_0 文件按 47 MiB 分片，按文件名顺序拼接后 SHA256 为 06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439。见 [Apache 2.0](Apache-2.0.txt)。
- [wllama 4.1.0](https://github.com/ngxson/wllama) 和 [llama.cpp](https://github.com/ggml-org/llama.cpp) 提供浏览器推理。
- [@pinyin-pro/data 1.3.1](https://github.com/chinese-data/pinyin-pro-data) 提供词表和拼音，部分词条向量使用 [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua) 释义。见 [许可声明](NOTICE.txt)。
