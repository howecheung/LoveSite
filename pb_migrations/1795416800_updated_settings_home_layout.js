/// <reference path="../pb_data/types.d.ts" />
// Plan A 首页布局：今日概览 / 快捷开始 / 今日待办的顺序与显隐。
// 只加 JSON 字段，不创建 settings 记录；客户端用默认值合并。
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_2769025244")

  collection.fields.addAt(14, new Field({
    "help": "",
    "hidden": false,
    "id": "json1806329140",
    "maxSize": 0,
    "name": "homeLayout",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "json"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_2769025244")
  collection.fields.removeById("json1806329140")
  return app.save(collection)
})
