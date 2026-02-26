<template>
  <div class="client-list">
    <div class="page-header">
      <h2>甲方列表</h2>
      <el-button type="primary" icon="Plus" @click="showCreateDialog = true">
        新增客户
      </el-button>
    </div>

    <!-- 搜索栏 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="客户名称">
          <el-input
            v-model="searchForm.clientName"
            placeholder="请输入客户名称"
          ></el-input>
        </el-form-item>
        <el-form-item label="客户状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态">
            <el-option label="全部" value=""></el-option>
            <el-option label="活跃" value="active"></el-option>
            <el-option label="暂停" value="paused"></el-option>
            <el-option label="终止" value="terminated"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="客户类型">
          <el-select v-model="searchForm.type" placeholder="请选择类型">
            <el-option label="全部" value=""></el-option>
            <el-option label="企业客户" value="enterprise"></el-option>
            <el-option label="个人客户" value="individual"></el-option>
            <el-option label="代理商" value="agent"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="创建时间">
          <el-date-picker
            v-model="searchForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
          >
          </el-date-picker>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 客户列表 -->
    <el-card class="table-card">
      <el-table :data="clientList" style="width: 100%" v-loading="loading">
        <el-table-column
          prop="name"
          label="客户名称"
          width="150"
        ></el-table-column>
        <el-table-column prop="type" label="客户类型" width="120">
          <template #default="scope">
            <el-tag :type="getTypeTag(scope.row.type)">
              {{ getTypeText(scope.row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="contactPerson"
          label="联系人"
          width="120"
        ></el-table-column>
        <el-table-column
          prop="phone"
          label="联系电话"
          width="150"
        ></el-table-column>
        <el-table-column
          prop="email"
          label="邮箱"
          width="200"
        ></el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="totalTasks"
          label="总任务数"
          width="100"
        ></el-table-column>
        <el-table-column prop="successRate" label="成功率" width="100">
          <template #default="scope"> {{ scope.row.successRate }}% </template>
        </el-table-column>
        <el-table-column
          prop="createTime"
          label="创建时间"
          width="180"
        ></el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="scope">
            <el-button size="small" @click="viewClient(scope.row)"
              >查看</el-button
            >
            <el-button
              size="small"
              type="primary"
              @click="editClient(scope.row)"
              >编辑</el-button
            >
            <el-button size="small" type="success" @click="viewTasks(scope.row)"
              >任务</el-button
            >
            <el-button
              size="small"
              type="danger"
              @click="deleteClient(scope.row)"
              >删除</el-button
            >
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          :current-page="pagination.currentPage"
          :page-sizes="[10, 20, 50, 100]"
          :page-size="pagination.pageSize"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
        >
        </el-pagination>
      </div>
    </el-card>

    <!-- 新建/编辑客户对话框 -->
    <el-dialog :title="dialogTitle" v-model="showCreateDialog" width="700px">
      <el-form
        :model="clientForm"
        :rules="clientRules"
        ref="clientForm"
        label-width="120px"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="客户名称" prop="name">
              <el-input
                v-model="clientForm.name"
                placeholder="请输入客户名称"
              ></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="客户类型" prop="type">
              <el-select v-model="clientForm.type" placeholder="请选择客户类型">
                <el-option label="企业客户" value="enterprise"></el-option>
                <el-option label="个人客户" value="individual"></el-option>
                <el-option label="代理商" value="agent"></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="联系人" prop="contactPerson">
              <el-input
                v-model="clientForm.contactPerson"
                placeholder="请输入联系人"
              ></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="phone">
              <el-input
                v-model="clientForm.phone"
                placeholder="请输入联系电话"
              ></el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="邮箱" prop="email">
              <el-input
                v-model="clientForm.email"
                placeholder="请输入邮箱"
              ></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="客户状态" prop="status">
              <el-select v-model="clientForm.status" placeholder="请选择状态">
                <el-option label="活跃" value="active"></el-option>
                <el-option label="暂停" value="paused"></el-option>
                <el-option label="终止" value="terminated"></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="公司地址">
          <el-input
            v-model="clientForm.address"
            placeholder="请输入公司地址"
          ></el-input>
        </el-form-item>

        <el-form-item label="客户描述">
          <el-input
            type="textarea"
            v-model="clientForm.description"
            placeholder="请输入客户描述"
          ></el-input>
        </el-form-item>

        <el-form-item label="备注">
          <el-input
            type="textarea"
            v-model="clientForm.remark"
            placeholder="请输入备注信息"
          ></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showCreateDialog = false">取消</el-button>
          <el-button type="primary" @click="saveClient">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: "ClientList",
  data() {
    return {
      loading: false,
      showCreateDialog: false,
      isEdit: false,
      searchForm: {
        clientName: "",
        status: "",
        type: "",
        dateRange: [],
      },
      clientForm: {
        name: "",
        type: "",
        contactPerson: "",
        phone: "",
        email: "",
        status: "active",
        address: "",
        description: "",
        remark: "",
      },
      clientRules: {
        name: [{ required: true, message: "请输入客户名称", trigger: "blur" }],
        type: [
          { required: true, message: "请选择客户类型", trigger: "change" },
        ],
        contactPerson: [
          { required: true, message: "请输入联系人", trigger: "blur" },
        ],
        phone: [
          { required: true, message: "请输入联系电话", trigger: "blur" },
          {
            pattern: /^1[3-9]\d{9}$/,
            message: "请输入正确的手机号码",
            trigger: "blur",
          },
        ],
        email: [
          { required: true, message: "请输入邮箱", trigger: "blur" },
          { type: "email", message: "请输入正确的邮箱格式", trigger: "blur" },
        ],
        status: [
          { required: true, message: "请选择客户状态", trigger: "change" },
        ],
      },
      clientList: [
        {
          id: 1,
          name: "客户A公司",
          type: "enterprise",
          contactPerson: "张三",
          phone: "13800138001",
          email: "zhangsan@example.com",
          status: "active",
          totalTasks: 15,
          successRate: 88.5,
          createTime: "2024-01-10 10:30:00",
        },
        {
          id: 2,
          name: "客户B个人",
          type: "individual",
          contactPerson: "李四",
          phone: "13800138002",
          email: "lisi@example.com",
          status: "active",
          totalTasks: 8,
          successRate: 92.1,
          createTime: "2024-01-12 14:20:00",
        },
        {
          id: 3,
          name: "代理商C",
          type: "agent",
          contactPerson: "王五",
          phone: "13800138003",
          email: "wangwu@example.com",
          status: "paused",
          totalTasks: 25,
          successRate: 85.3,
          createTime: "2024-01-08 09:15:00",
        },
      ],
      pagination: {
        currentPage: 1,
        pageSize: 10,
        total: 0,
      },
    };
  },
  computed: {
    dialogTitle() {
      return this.isEdit ? "编辑客户" : "新增客户";
    },
  },
  mounted() {
    this.loadClientList();
  },
  methods: {
    loadClientList() {
      this.loading = true;
      // 模拟API调用
      setTimeout(() => {
        this.loading = false;
        this.pagination.total = this.clientList.length;
      }, 1000);
    },
    handleSearch() {
      this.pagination.currentPage = 1;
      this.loadClientList();
    },
    resetSearch() {
      this.searchForm = {
        clientName: "",
        status: "",
        type: "",
        dateRange: [],
      };
      this.handleSearch();
    },
    getTypeTag(type) {
      const tagMap = {
        enterprise: "primary",
        individual: "success",
        agent: "warning",
      };
      return tagMap[type] || "info";
    },
    getTypeText(type) {
      const textMap = {
        enterprise: "企业客户",
        individual: "个人客户",
        agent: "代理商",
      };
      return textMap[type] || "未知";
    },
    getStatusType(status) {
      const statusMap = {
        active: "success",
        paused: "warning",
        terminated: "danger",
      };
      return statusMap[status] || "info";
    },
    getStatusText(status) {
      const statusMap = {
        active: "活跃",
        paused: "暂停",
        terminated: "终止",
      };
      return statusMap[status] || "未知";
    },
    viewClient(client) {
      this.$message.info(`查看客户: ${client.name}`);
    },
    editClient(client) {
      this.isEdit = true;
      this.clientForm = { ...client };
      this.showCreateDialog = true;
    },
    viewTasks(client) {
      this.$router.push({
        name: "client-tasks",
        query: { clientId: client.id, clientName: client.name },
      });
    },
    deleteClient(client) {
      this.$confirm(`确定要删除客户"${client.name}"吗？`, "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      }).then(() => {
        this.$message.success("删除成功");
        this.loadClientList();
      });
    },
    saveClient() {
      this.$refs.clientForm.validate((valid) => {
        if (valid) {
          const action = this.isEdit ? "更新" : "创建";
          this.$message.success(`客户${action}成功`);
          this.showCreateDialog = false;
          this.resetForm();
          this.loadClientList();
        }
      });
    },
    resetForm() {
      this.isEdit = false;
      this.clientForm = {
        name: "",
        type: "",
        contactPerson: "",
        phone: "",
        email: "",
        status: "active",
        address: "",
        description: "",
        remark: "",
      };
    },
    handleSizeChange(val) {
      this.pagination.pageSize = val;
      this.loadClientList();
    },
    handleCurrentChange(val) {
      this.pagination.currentPage = val;
      this.loadClientList();
    },
  },
};
</script>

<style lang="scss" scoped>
.client-list {
  padding: 20px;
  background: #f5f5f5;
  min-height: calc(100vh - 60px);

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;

    h2 {
      margin: 0;
      color: #333;
    }
  }

  .search-card {
    margin-bottom: 20px;

    .search-form {
      .el-form-item {
        margin-bottom: 10px;
      }
    }
  }

  .table-card {
    .pagination {
      margin-top: 20px;
      text-align: right;
    }
  }
}
</style>
