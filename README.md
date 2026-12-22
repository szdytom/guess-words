# 变调猜词

[打开网页](https://szdytom.github.io/guess-words/)。输入两条中文提示，查看最多三对双字词和拼音。每个位置的两个字都同音异调，每条提示都会排除含有本条提示用字的答案。

网页复用 solve.py 默认 center 模式的 Q8_0 权重和词条向量。先归一化词条向量，减去均值后再次归一化。center.bin 首行是均值，后续 9,644 行是处理后的词条，每行有 1,024 个小端 float32。浏览器对查询做相同处理，再按两侧余弦相似度之和排序。不同推理运行库可能产生排名差异。

打开页面自动预加载，首次共约 690 MB，推荐电脑浏览器。计算在浏览器本地完成。本地预览可在仓库目录运行 python3 -m http.server 8000 后打开 http://localhost:8000/ 。

## 资源

- [Qwen3-Embedding-0.6B-GGUF](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B-GGUF) 的 Q8_0 文件按 47 MiB 分片，按文件名顺序拼接后 SHA256 为 06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439。见 [Apache 2.0](Apache-2.0.txt)。
- [wllama 4.1.0](https://github.com/ngxson/wllama) 和 [llama.cpp](https://github.com/ggml-org/llama.cpp) 提供浏览器推理。
- [@pinyin-pro/data 1.3.1](https://github.com/chinese-data/pinyin-pro-data) 提供词表和拼音，部分词条向量使用 [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua) 释义。见 [许可声明](NOTICE.txt)。
