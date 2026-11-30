# -*- coding: utf-8 -*-
"""Страница записи голоса (site/zapis/) в хранилище Selectel.

Нужны ключи Selectel в среде: AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY (в репо их нет).

  python tools/selectel_zapis.py upload [уже_записано.json]
      Кладёт копию site/zapis/index.html в бакет gruppa-deti-zapis (zapis/index.html)
      с подписанными ссылками на сохранение каждой записи. Печатает ссылку для Дарьи.
      Ссылки живут 7 дней (больше Selectel не даёт) — потом запустить ещё раз.
      Необязательный json: {"ba1":1,...} — что уже записано раньше (site/audio/voice/index.json),
      эти слоги на странице отмечены как готовые.

  python tools/selectel_zapis.py pull
      Скачивает записи Дарьи (zapisi/<id>.wav) в voice-selectel/ в репозитории.
      tools/fetch_voice.py при выкладке кладёт их в site/audio/voice/.
"""
import json, os, subprocess, sys
import boto3
from botocore.config import Config

EP, REG, BUCKET = "https://s3.ru-7.storage.selcloud.ru", "ru-7", "gruppa-deti-zapis"
TTL = 7 * 24 * 3600
PUBLIC = "https://841cfb7e-ad01-408c-a4b6-26b30dee9c90.selstorage.ru"  # публичный домен бакета
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
PAGE = os.path.join(ROOT, "site", "zapis", "index.html")
s3 = boto3.client("s3", endpoint_url=EP, region_name=REG,
                  config=Config(signature_version="s3v4", s3={"addressing_style": "path"}))


def page_items():
    """Список id слогов/слов — берём прямо из страницы (как она сама их считает)."""
    js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();"
          "await p.route(/^https?:/,r=>r.abort());await p.goto('file://'+process.argv[1]);"
          "console.log(JSON.stringify(await p.evaluate(()=>ITEMS)));await b.close();})();")
    out = subprocess.run(["node", "-e", js, os.path.abspath(PAGE)], capture_output=True, text=True, check=True).stdout
    return json.loads(out.strip().splitlines()[-1])


def sign(op, **kw):
    return s3.generate_presigned_url(op, Params=dict(Bucket=BUCKET, **kw), ExpiresIn=TTL)


def upload(had_path=None):
    ids = page_items()
    had = list(json.load(open(had_path))) if had_path else []
    if had:  # для постоянной страницы (вход по ключу)
        s3.put_object(Bucket=BUCKET, Key="zapis/had.json", Body=json.dumps({i: 1 for i in had}).encode(), ContentType="application/json")
    cfg = {"list": sign("list_objects_v2", Prefix="zapisi/", MaxKeys=1000),
           "put": {i: sign("put_object", Key=f"zapisi/{i}.wav") for i in ids},
           "get": {i: sign("get_object", Key=f"zapisi/{i}.wav") for i in ids},
           "had": had}
    html = open(PAGE, encoding="utf-8").read()
    mark = '<div class="w" id="app"></div>'
    assert html.count(mark) == 1
    html = html.replace(mark, mark + "\n<script>window.SEL=" + json.dumps(cfg, separators=(",", ":")) + "</script>")
    s3.put_object(Bucket=BUCKET, Key="zapis/index.html", Body=html.encode("utf-8"),
                  ContentType="text/html; charset=utf-8", CacheControl="no-cache")
    # постоянная страница (вход по ключу): публичный домен бакета
    s3.upload_file(PAGE, BUCKET, "zapis/postoyannaya.html",
                   ExtraArgs={"ContentType": "text/html; charset=utf-8", "CacheControl": "no-cache"})
    print("Постоянная ссылка:", PUBLIC + "/zapis/postoyannaya.html")
    print(len(ids), "записей на странице")
    print(sign("get_object", Key="zapis/index.html"))


def pull():
    out = os.path.join(ROOT, "voice-selectel")
    os.makedirs(out, exist_ok=True)
    n = 0
    for page in s3.get_paginator("list_objects_v2").paginate(Bucket=BUCKET, Prefix="zapisi/"):
        for o in page.get("Contents", []):
            k = o["Key"]
            if not k.endswith(".wav"):
                continue
            s3.download_file(BUCKET, k, os.path.join(out, os.path.basename(k)))
            n += 1
    print("Скачано записей:", n)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "upload":
        upload(sys.argv[2] if len(sys.argv) > 2 else None)
    elif cmd == "pull":
        pull()
    else:
        print(__doc__)
