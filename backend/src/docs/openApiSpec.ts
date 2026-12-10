export function buildOpenApiSpec(port: number): Record<string, unknown> {
  return {
    openapi: '3.1.0',
    info: {
      title: 'KCON UEH Backend API',
      version: '1.1.0',
      description:
        'REST + SSE API cho hệ thống KCON UEH (Website Sinh viên & BTC Admin, Mobile App & Widgets, UehProvider Adapter và bộ đọc lịch .ics).',
    },
    servers: [
      {
        url: `http://localhost:${port}`,
        description: 'KCON Local API Server',
      },
    ],
    tags: [
      { name: 'System', description: 'Kiểm tra trạng thái hệ thống & tài liệu API' },
      { name: 'Auth', description: 'Xác thực Sinh viên UEH & Ban tổ chức KQM' },
      { name: 'UEH Provider', description: 'Adapter tích hợp UEH SSO & Thời khóa biểu .ics' },
      { name: 'State', description: 'Ảnh chụp toàn bộ trạng thái ứng dụng' },
      { name: 'Activities', description: 'Quản lý hoạt động KQM & thao tác sinh viên' },
      { name: 'DRL', description: 'Điểm rèn luyện DRS 5 nhóm & lọc gợi ý' },
      { name: 'Calendar', description: 'Đồng bộ lịch phụ KCON - Cơ hội KQM' },
      { name: 'Notifications', description: 'Push Notification tương tác 2 nút' },
      { name: 'Realtime', description: 'Luồng Server-Sent Events (SSE)' },
    ],
    paths: {
      '/api/health': {
        get: {
          tags: ['System'],
          summary: 'Health check',
          responses: {
            '200': { description: 'Trạng thái sẵn sàng của KCON backend' },
          },
        },
      },
      '/api/openapi.json': {
        get: {
          tags: ['System'],
          summary: 'OpenAPI 3.1 JSON specification',
          responses: {
            '200': { description: 'Tài liệu OpenAPI 3.1 JSON' },
          },
        },
      },
      '/api/docs': {
        get: {
          tags: ['System'],
          summary: 'Interactive HTML API catalog',
          responses: {
            '200': { description: 'Trang HTML danh mục API KCON & UehProvider' },
          },
        },
      },
      '/api/auth/ueh': {
        post: {
          tags: ['Auth'],
          summary: 'Đăng nhập Sinh viên UEH qua UehProvider (Google Workspace OIDC hoặc email .edu)',
          requestBody: {
            required: false,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UehAuthRequest' },
              },
            },
          },
          responses: {
            '200': { description: 'Đăng nhập thành công, trả về AuthState' },
            '400': { description: 'Email hoặc id_token không thuộc tên miền UEH/.edu' },
            '501': { description: 'Official UEH API chưa được cấu hình' },
          },
        },
      },
      '/api/auth/btc': {
        post: {
          tags: ['Auth'],
          summary: 'Đăng nhập cổng Ban tổ chức KQM',
          requestBody: {
            required: false,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { department: { type: 'string' } },
                },
              },
            },
          },
          responses: { '200': { description: 'Đăng nhập BTC thành công' } },
        },
      },
      '/api/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Đăng xuất phiên làm việc hiện tại',
          responses: { '200': { description: 'Đã đăng xuất' } },
        },
      },
      '/api/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Lấy thông tin phiên đăng nhập hiện tại',
          responses: { '200': { description: 'AuthState hiện tại' } },
        },
      },
      '/api/ueh/provider': {
        get: {
          tags: ['UEH Provider'],
          summary: 'Xem trạng thái và năng lực UehProvider hiện tại',
          responses: {
            '200': {
              description: 'UehProviderStatus',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/UehProviderStatus' },
                },
              },
            },
          },
        },
      },
      '/api/ueh/timetable/import-ics': {
        post: {
          tags: ['UEH Provider'],
          summary: 'Nhập thời khóa biểu sinh viên UEH từ tệp RFC 5545 .ics',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['icsText'],
                  properties: {
                    icsText: {
                      type: 'string',
                      description: 'Nội dung văn bản RFC 5545 (.ics) chứa VEVENT lịch học UEH',
                    },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Nhập lịch thành công và cập nhật đối chiếu trùng lịch' },
            '400': { description: 'Nội dung .ics không hợp lệ hoặc không có VEVENT hợp lệ' },
            '501': { description: 'Official UEH API chưa được cấu hình' },
          },
        },
      },
      '/api/state': {
        get: {
          tags: ['State'],
          summary: 'Lấy toàn bộ snapshot dữ liệu KCON',
          responses: {
            '200': {
              description: 'KconStateSnapshot',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/KconStateSnapshot' },
                },
              },
            },
          },
        },
      },
      '/api/activities': {
        get: {
          tags: ['Activities'],
          summary:
            'Danh sách hoạt động KQM & UEH DRS 2026 - HKC (lọc status, drlGroupId, topic, semester, unitCode, drsStatus, criteriaCode, greenCampusOnly, search)',
          parameters: [
            { name: 'status', in: 'query', schema: { type: 'string' } },
            { name: 'drlGroupId', in: 'query', schema: { type: 'string' } },
            { name: 'topic', in: 'query', schema: { type: 'string' } },
            { name: 'includeCompletedDrl', in: 'query', schema: { type: 'string' } },
            { name: 'eligibleOnly', in: 'query', schema: { type: 'string' } },
            { name: 'semester', in: 'query', schema: { type: 'string' } },
            { name: 'drsStatus', in: 'query', schema: { type: 'string' } },
            { name: 'unitCode', in: 'query', schema: { type: 'string' } },
            { name: 'criteriaCode', in: 'query', schema: { type: 'string' } },
            { name: 'greenCampusOnly', in: 'query', schema: { type: 'string' } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Danh sách hoạt động' } },
        },
        post: {
          tags: ['Activities'],
          summary: 'BTC Admin tạo hoạt động KQM mới và đồng bộ hệ thống',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CreateActivityInput' },
              },
            },
          },
          responses: {
            '201': { description: 'Tạo hoạt động thành công' },
            '400': { description: 'Dữ liệu đầu vào không hợp lệ' },
          },
        },
      },
      '/api/activities/{id}': {
        patch: {
          tags: ['Activities'],
          summary: 'BTC Admin chỉnh sửa hoạt động (tự bắn Push đổi lịch nếu đã chốt)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Cập nhật thành công' }, '404': { description: 'Không tìm thấy' } },
        },
        delete: {
          tags: ['Activities'],
          summary: 'Xóa hoạt động khỏi hệ thống',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Đã xóa hoạt động' }, '404': { description: 'Không tìm thấy' } },
        },
      },
      '/api/activities/{id}/commit': {
        post: {
          tags: ['Activities'],
          summary: 'Sinh viên chốt tham gia (+ Lưu lịch)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Đã chốt tham gia' }, '404': { description: 'Không tìm thấy' } },
        },
      },
      '/api/activities/{id}/skip': {
        post: {
          tags: ['Activities'],
          summary: 'Sinh viên bỏ qua hoạt động (- Bỏ qua)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Đã bỏ qua' }, '404': { description: 'Không tìm thấy' } },
        },
      },
      '/api/activities/{id}/restore': {
        post: {
          tags: ['Activities'],
          summary: 'Khôi phục hoạt động đã bỏ qua về danh sách gợi ý',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Đã khôi phục' }, '404': { description: 'Không tìm thấy' } },
        },
      },
      '/api/activities/{id}/register': {
        post: {
          tags: ['Activities'],
          summary: 'Ghi nhận lượt mở biểu mẫu đăng ký',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Đã ghi nhận đăng ký' }, '404': { description: 'Không tìm thấy' } },
        },
      },
      '/api/activities/{id}/deadline-push': {
        post: {
          tags: ['Activities'],
          summary: 'BTC Admin phát thông báo đẩy nhắc hạn đăng ký',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '201': { description: 'Đã tạo thông báo nhắc hạn' }, '404': { description: 'Không tìm thấy' } },
        },
      },
      '/api/drl/{groupId}': {
        patch: {
          tags: ['DRL'],
          summary: 'Cập nhật điểm ĐRL DRS hoặc bật/tắt overrideSuggest',
          parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    score: { type: 'number' },
                    overrideSuggest: { type: 'boolean' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Cập nhật ĐRL và lọc lại hoạt động phù hợp' },
            '400': { description: 'Giá trị điểm hoặc overrideSuggest không hợp lệ' },
            '404': { description: 'Không tìm thấy nhóm ĐRL' },
          },
        },
      },
      '/api/calendar/sync': {
        post: {
          tags: ['Calendar'],
          summary: 'Đồng bộ lịch cá nhân Google Calendar & đối chiếu trùng lịch',
          responses: {
            '200': { description: 'Đồng bộ thành công' },
            '400': { description: 'Sự kiện lịch cá nhân có mốc thời gian không hợp lệ' },
          },
        },
      },
      '/api/calendar/events/{id}': {
        delete: {
          tags: ['Calendar'],
          summary: 'Xóa sự kiện trên lịch phụ KCON (chuyển hoạt động sang Đã bỏ qua)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Đã xóa sự kiện lịch' }, '404': { description: 'Không tìm thấy' } },
        },
      },
      '/api/notifications': {
        get: {
          tags: ['Notifications'],
          summary: 'Danh sách thông báo đẩy tương tác',
          responses: { '200': { description: 'Danh sách thông báo' } },
        },
      },
      '/api/notifications/{id}/action': {
        post: {
          tags: ['Notifications'],
          summary: 'Phản hồi thông báo đẩy 2 nút (choice: yes | no)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['choice'],
                  properties: { choice: { type: 'string', enum: ['yes', 'no'] } },
                },
              },
            },
          },
          responses: { '200': { description: 'Đã xử lý hành động thông báo' }, '400': { description: 'choice không hợp lệ' } },
        },
      },
      '/api/events/stream': {
        get: {
          tags: ['Realtime'],
          summary: 'Luồng SSE cập nhật thời gian thực cho Web & Mobile',
          responses: { '200': { description: 'text/event-stream' } },
        },
      },
    },
    components: {
      schemas: {
        UehAuthRequest: {
          type: 'object',
          properties: {
            idToken: { type: 'string', description: 'Google OIDC id_token (tùy chọn)' },
            accessToken: { type: 'string', description: 'Google OAuth access_token kèm quyền Calendar (tùy chọn)' },
            email: { type: 'string', description: 'Email UEH (@st.ueh.edu.vn / @ueh.edu.vn)' },
            fullName: { type: 'string', description: 'Họ tên sinh viên (tùy chọn)' },
            userName: { type: 'string', description: 'Bí danh hiển thị (tùy chọn)' },
            calendarConnected: { type: 'boolean', description: 'Đánh dấu đồng bộ Google Calendar ngay khi đăng nhập' },
            personalEvents: { type: 'array', items: { type: 'object' }, description: 'Sự kiện lịch cá nhân từ Google Calendar' },
          },
        },
        UehProviderStatus: {
          type: 'object',
          properties: {
            mode: { type: 'string', enum: ['google-workspace', 'official-ueh'] },
            ready: { type: 'boolean' },
            supportedModes: { type: 'array', items: { type: 'string' } },
            allowedDomains: { type: 'array', items: { type: 'string' } },
            googleOidcConfigured: { type: 'boolean' },
            googleClientId: { type: 'string' },
            officialApiConfigured: { type: 'boolean' },
            capabilities: { type: 'object' },
            diagnostics: { type: 'string' },
          },
        },
        CreateActivityInput: {
          type: 'object',
          required: [
            'title',
            'organizer',
            'topic',
            'regOpenAt',
            'regDeadlineAt',
            'eventStartAt',
            'durationMinutes',
            'location',
            'regUrl',
            'description',
            'benefits',
            'drlGroupId',
            'drlPoints',
          ],
          properties: {
            title: { type: 'string' },
            shortTitle: { type: 'string' },
            organizer: { type: 'string' },
            topic: { type: 'string' },
            publishedAt: { type: 'string', format: 'date-time' },
            regOpenAt: { type: 'string', format: 'date-time' },
            regDeadlineAt: { type: 'string', format: 'date-time' },
            eventStartAt: { type: 'string', format: 'date-time' },
            durationMinutes: { type: 'integer', minimum: 15 },
            location: { type: 'string' },
            regUrl: { type: 'string', format: 'uri' },
            description: { type: 'string', maxLength: 220 },
            benefits: { type: 'string' },
            drlGroupId: { type: 'string' },
            drlPoints: { type: 'integer', minimum: 1, maximum: 10 },
            activityCode: { type: 'string' },
            semester: { type: 'string' },
            unitCode: { type: 'string' },
            drsStatus: {
              type: 'string',
              enum: [
                'Đang mở đăng ký',
                'Đã duyệt',
                'Đang tổ chức',
                'Đã tổ chức',
                'Hoàn thành',
                'Đã kết thúc',
              ],
            },
            drsCriteriaCodes: { type: 'array', items: { type: 'string' } },
            greenCampusCodes: { type: 'array', items: { type: 'string' } },
          },
        },
        KconStateSnapshot: {
          type: 'object',
          properties: {
            auth: { type: 'object' },
            drlGroups: { type: 'array', items: { type: 'object' } },
            personalEvents: { type: 'array', items: { type: 'object' } },
            activities: { type: 'array', items: { type: 'object' } },
            notifications: { type: 'array', items: { type: 'object' } },
            kconCalendarEvents: { type: 'array', items: { type: 'object' } },
            totalDrlScore: { type: 'integer' },
            baseCompletedCount: { type: 'integer' },
            referenceNow: { type: 'string' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
              },
            },
          },
        },
      },
    },
  };
}
