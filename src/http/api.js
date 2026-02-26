export default {
  user: {
    login: '/web/user/login',
    publicKey: '/web/user/rsaPublicKey'
  },
  task: {
    list: '/web/taskgroup/list',
    strategy: '/web/taskgroup/strategy',
    add: '/web/taskgroup/create',
    copy: '/web/taskgroup/copy',
    del: '/web/taskgroup/delete',
    detail: '/web/taskgroup/detail',
    template: '/web/taskgroup/excel/template',
    create: '/web/taskgroup/create-excel',
    task: '/web/job/list',
    executeFail: '/web/job/fail/execute',
    executeFailBatch: '/web/job/fail/executes',
    executeComplete: '/web/job/complete/execute',
  },
  strategy: {
    list: '/web/strategy/listing',
    add: '/web/strategy/add',
    update: '/web/strategy/update',
    status: '/web/strategy/status',
    robot: '/web/strategy/list/robot',
    label: '/web/strategy/list/label',
    detail: '/web/strategy/detail',
    del: '/web/strategy/delete',
    copy: '/web/strategy/copy',
    draft: '/web/strategy/draft',
    ivrList: '/web/ivr/template/list',
    line: '/web/line/list',
    defaultLine: '/web/strategy/default/line',
    waba: '/web/waba/template/list'
  },
  params: {
    list: '/web/param/list',
    edit: '/web/param/update',
    add: '/web/param/create',
    batchEdit: '/web/param/batch/update'
  },
  tenant: {
    list: '/web/platform/tenant'
  },
  callDetail: {
    list: '/web/taskrecord/list',
    url: '/web/taskrecord/download',
    stratey: '/web/strategy/curuser/strategy',
    chunkInfo: '/web/taskrecord/chunk/info',
    chunkDownload: '/web/taskrecord/chunk/download'
  },
  message: {
    list: '/web/message/list'
  }
}
