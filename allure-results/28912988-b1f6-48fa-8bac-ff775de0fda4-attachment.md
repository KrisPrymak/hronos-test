# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: data-integrity-ui-api.spec.ts >> Целостность данных: БД→API→UI >> данные из GET /time-tracking/my отображаются в "Мое рабочее время" (минимальная проверка)
- Location: tests/ui/data-integrity-ui-api.spec.ts:159:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('28.11.2025')
Expected: visible
Error: strict mode violation: getByText('28.11.2025') resolved to 2 elements:
    1) <td class="ant-table-cell">28.11.2025</td> aka getByRole('cell', { name: '28.11.2025' }).first()
    2) <td class="ant-table-cell">28.11.2025</td> aka getByRole('cell', { name: '28.11.2025' }).nth(1)

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for getByText('28.11.2025')

```

# Page snapshot

```yaml
- generic [ref=e4]:
  - generic [ref=e5]:
    - generic [ref=e6]:
      - heading "Корпоративная система" [level=3] [ref=e7]
      - button "menu-fold" [ref=e8] [cursor=pointer]:
        - img "menu-fold" [ref=e10]:
          - img [ref=e11]
    - menu [ref=e14]:
      - menuitem "home Главное меню" [ref=e15] [cursor=pointer]:
        - img "home" [ref=e16]:
          - img [ref=e17]
        - generic [ref=e19]: Главное меню
      - menuitem "team Сотрудники" [ref=e20] [cursor=pointer]:
        - img "team" [ref=e21]:
          - img [ref=e22]
        - generic [ref=e24]: Сотрудники
      - menuitem "apartment Департаменты" [ref=e25] [cursor=pointer]:
        - img "apartment" [ref=e26]:
          - img [ref=e27]
        - generic [ref=e29]: Департаменты
      - menuitem "idcard Должности" [ref=e30] [cursor=pointer]:
        - img "idcard" [ref=e31]:
          - img [ref=e32]
        - generic [ref=e34]: Должности
      - menuitem "clock-circle Мое рабочее время" [active] [ref=e35] [cursor=pointer]:
        - img "clock-circle" [ref=e36]:
          - img [ref=e37]
        - generic [ref=e40]: Мое рабочее время
      - menuitem "project Проектная деятельность" [ref=e41] [cursor=pointer]:
        - img "project" [ref=e42]:
          - img [ref=e43]
        - generic [ref=e45]: Проектная деятельность
      - menuitem "calendar Производственный календарь" [ref=e46] [cursor=pointer]:
        - img "calendar" [ref=e47]:
          - img [ref=e48]
        - generic [ref=e50]: Производственный календарь
      - menuitem "comment Обратная связь" [ref=e51] [cursor=pointer]:
        - img "comment" [ref=e52]:
          - img [ref=e53]
        - generic [ref=e57]: Обратная связь
      - menuitem "user Личный кабинет" [ref=e58] [cursor=pointer]:
        - img "user" [ref=e59]:
          - img [ref=e60]
        - generic [ref=e62]: Личный кабинет
      - menuitem "notification Новости" [ref=e63] [cursor=pointer]:
        - img "notification" [ref=e64]:
          - img [ref=e65]
        - generic [ref=e67]: Новости
      - menuitem "bar-chart Отчеты" [ref=e68] [cursor=pointer]:
        - img "bar-chart" [ref=e69]:
          - img [ref=e70]
        - generic [ref=e72]: Отчеты
      - menuitem "setting Панель администратора" [expanded] [ref=e73] [cursor=pointer]:
        - img "setting" [ref=e74]:
          - img [ref=e75]
        - generic [ref=e77]: Панель администратора
      - menu [ref=e78]:
        - menuitem "notification Управление новостями" [ref=e79] [cursor=pointer]:
          - img "notification" [ref=e80]:
            - img [ref=e81]
          - generic [ref=e83]: Управление новостями
    - generic [ref=e84]:
      - generic [ref=e85]:
        - img "user" [ref=e87]:
          - img [ref=e88]
        - generic [ref=e90]:
          - paragraph [ref=e91]: Мария Иванова
          - paragraph [ref=e92]: Администратор
      - button "logout Выход" [ref=e93] [cursor=pointer]:
        - img "logout" [ref=e95]:
          - img [ref=e96]
        - generic [ref=e98]: Выход
  - main [ref=e99]:
    - generic [ref=e100]:
      - generic [ref=e101]:
        - heading "Мое рабочее время" [level=2] [ref=e102]
        - button "plus Добавить запись" [ref=e103] [cursor=pointer]:
          - img "plus" [ref=e105]:
            - img [ref=e106]
          - generic [ref=e109]: Добавить запись
      - generic [ref=e110]:
        - generic [ref=e114]:
          - generic [ref=e115]: Сегодня
          - generic [ref=e116]:
            - img "clock-circle" [ref=e118]:
              - img [ref=e119]
            - generic [ref=e122]: "0"
            - generic [ref=e123]: ч
        - generic [ref=e127]:
          - generic [ref=e128]: На этой неделе
          - generic [ref=e129]:
            - img "clock-circle" [ref=e131]:
              - img [ref=e132]
            - generic [ref=e135]: "0"
            - generic [ref=e136]: ч
        - generic [ref=e140]:
          - generic [ref=e141]: В этом месяце
          - generic [ref=e142]:
            - img "clock-circle" [ref=e144]:
              - img [ref=e145]
            - generic [ref=e148]: "0"
            - generic [ref=e149]: ч
        - generic [ref=e153]:
          - generic [ref=e154]: Всего
          - generic [ref=e155]:
            - img "clock-circle" [ref=e157]:
              - img [ref=e158]
            - generic [ref=e161]: "76"
            - generic [ref=e162]: ч
      - generic [ref=e163]:
        - generic [ref=e166]: История записей времени
        - generic [ref=e170]:
          - table [ref=e174]:
            - rowgroup [ref=e176]:
              - row "Дата Проект Часы Действия" [ref=e177]:
                - columnheader "Дата" [ref=e178] [cursor=pointer]:
                  - generic [ref=e179]:
                    - generic [ref=e180]: Дата
                    - generic [ref=e182]:
                      - img [ref=e183]:
                        - img [ref=e184]
                      - img [ref=e186]:
                        - img [ref=e187]
                - columnheader "Проект" [ref=e189]
                - columnheader "Часы" [ref=e190]
                - columnheader "Действия" [ref=e191]
            - rowgroup [ref=e192]:
              - row "28.11.2025 Организация нового года 8 ч edit delete" [ref=e193]:
                - cell "28.11.2025" [ref=e194]
                - cell "Организация нового года" [ref=e195]
                - cell "8 ч" [ref=e196]
                - cell "edit delete" [ref=e197]:
                  - generic [ref=e198]:
                    - button "edit" [ref=e199] [cursor=pointer]:
                      - img "edit" [ref=e201]:
                        - img [ref=e202]
                    - button "delete" [ref=e204] [cursor=pointer]:
                      - img "delete" [ref=e206]:
                        - img [ref=e207]
              - row "31.10.2025 Ведение дополнительных занятий у иностранных студентов 1 ч edit delete" [ref=e209]:
                - cell "31.10.2025" [ref=e210]
                - cell "Ведение дополнительных занятий у иностранных студентов" [ref=e211]
                - cell "1 ч" [ref=e212]
                - cell "edit delete" [ref=e213]:
                  - generic [ref=e214]:
                    - button "edit" [ref=e215] [cursor=pointer]:
                      - img "edit" [ref=e217]:
                        - img [ref=e218]
                    - button "delete" [ref=e220] [cursor=pointer]:
                      - img "delete" [ref=e222]:
                        - img [ref=e223]
              - row "20.11.2025 Организация нового года 4 ч edit delete" [ref=e225]:
                - cell "20.11.2025" [ref=e226]
                - cell "Организация нового года" [ref=e227]
                - cell "4 ч" [ref=e228]
                - cell "edit delete" [ref=e229]:
                  - generic [ref=e230]:
                    - button "edit" [ref=e231] [cursor=pointer]:
                      - img "edit" [ref=e233]:
                        - img [ref=e234]
                    - button "delete" [ref=e236] [cursor=pointer]:
                      - img "delete" [ref=e238]:
                        - img [ref=e239]
              - row "01.10.2025 Ведение дополнительных занятий у иностранных студентов 10 ч edit delete" [ref=e241]:
                - cell "01.10.2025" [ref=e242]
                - cell "Ведение дополнительных занятий у иностранных студентов" [ref=e243]
                - cell "10 ч" [ref=e244]
                - cell "edit delete" [ref=e245]:
                  - generic [ref=e246]:
                    - button "edit" [ref=e247] [cursor=pointer]:
                      - img "edit" [ref=e249]:
                        - img [ref=e250]
                    - button "delete" [ref=e252] [cursor=pointer]:
                      - img "delete" [ref=e254]:
                        - img [ref=e255]
              - row "28.11.2025 Ведение дополнительных занятий у иностранных студентов 23 ч edit delete" [ref=e257]:
                - cell "28.11.2025" [ref=e258]
                - cell "Ведение дополнительных занятий у иностранных студентов" [ref=e259]
                - cell "23 ч" [ref=e260]
                - cell "edit delete" [ref=e261]:
                  - generic [ref=e262]:
                    - button "edit" [ref=e263] [cursor=pointer]:
                      - img "edit" [ref=e265]:
                        - img [ref=e266]
                    - button "delete" [ref=e268] [cursor=pointer]:
                      - img "delete" [ref=e270]:
                        - img [ref=e271]
              - row "12.11.2024 Организация нового года 13 ч edit delete" [ref=e273]:
                - cell "12.11.2024" [ref=e274]
                - cell "Организация нового года" [ref=e275]
                - cell "13 ч" [ref=e276]
                - cell "edit delete" [ref=e277]:
                  - generic [ref=e278]:
                    - button "edit" [ref=e279] [cursor=pointer]:
                      - img "edit" [ref=e281]:
                        - img [ref=e282]
                    - button "delete" [ref=e284] [cursor=pointer]:
                      - img "delete" [ref=e286]:
                        - img [ref=e287]
              - row "10.06.2025 Ведение дополнительных занятий у иностранных студентов 1 ч edit delete" [ref=e289]:
                - cell "10.06.2025" [ref=e290]
                - cell "Ведение дополнительных занятий у иностранных студентов" [ref=e291]
                - cell "1 ч" [ref=e292]
                - cell "edit delete" [ref=e293]:
                  - generic [ref=e294]:
                    - button "edit" [ref=e295] [cursor=pointer]:
                      - img "edit" [ref=e297]:
                        - img [ref=e298]
                    - button "delete" [ref=e300] [cursor=pointer]:
                      - img "delete" [ref=e302]:
                        - img [ref=e303]
              - row "01.12.2025 Ведение дополнительных занятий у иностранных студентов 8 ч edit delete" [ref=e305]:
                - cell "01.12.2025" [ref=e306]
                - cell "Ведение дополнительных занятий у иностранных студентов" [ref=e307]
                - cell "8 ч" [ref=e308]
                - cell "edit delete" [ref=e309]:
                  - generic [ref=e310]:
                    - button "edit" [ref=e311] [cursor=pointer]:
                      - img "edit" [ref=e313]:
                        - img [ref=e314]
                    - button "delete" [ref=e316] [cursor=pointer]:
                      - img "delete" [ref=e318]:
                        - img [ref=e319]
              - row "02.12.2025 Организация нового года 8 ч edit delete" [ref=e321]:
                - cell "02.12.2025" [ref=e322]
                - cell "Организация нового года" [ref=e323]
                - cell "8 ч" [ref=e324]
                - cell "edit delete" [ref=e325]:
                  - generic [ref=e326]:
                    - button "edit" [ref=e327] [cursor=pointer]:
                      - img "edit" [ref=e329]:
                        - img [ref=e330]
                    - button "delete" [ref=e332] [cursor=pointer]:
                      - img "delete" [ref=e334]:
                        - img [ref=e335]
          - list [ref=e337]:
            - listitem "Назад" [ref=e338]:
              - button "left" [disabled] [ref=e339]:
                - img "left" [ref=e340]:
                  - img [ref=e341]
            - listitem "1" [ref=e343] [cursor=pointer]:
              - generic [ref=e344]: "1"
            - listitem "Вперед" [ref=e345]:
              - button "right" [disabled] [ref=e346]:
                - img "right" [ref=e347]:
                  - img [ref=e348]
```

# Test source

```ts
  94  |     expect([200, 201]).toContain(loginRes.status());
  95  |     const token = extractJwtFromText(await loginRes.text());
  96  | 
  97  |     const projectsRes = await apiContext.get('/projects', {
  98  |       headers: { Authorization: `Bearer ${token}` }
  99  |     });
  100 |     expect(projectsRes.status()).toBe(200);
  101 | 
  102 |     const projectsPayload = await projectsRes.json();
  103 |     const projects = normalizeListPayload(projectsPayload);
  104 |     expect(projects.length).toBeGreaterThan(0);
  105 | 
  106 |     const firstProject = projects.find((p) => typeof p.name === 'string') ?? projects[0];
  107 |     const expectedProjectName = typeof firstProject.name === 'string' ? firstProject.name : undefined;
  108 | 
  109 |     logger.info('Open UI and navigate to Projects');
  110 |     const projectsPage = new ProjectsPage(page);
  111 |     await projectsPage.openFromMenu();
  112 |     await projectsPage.expectContentVisible();
  113 | 
  114 |     if (expectedProjectName) {
  115 |       await expect(page.getByText(expectedProjectName, { exact: false })).toBeVisible();
  116 |     } else {
  117 |       await expect(projectsPage.content.first()).toBeVisible();
  118 |     }
  119 | 
  120 |     await apiContext.dispose();
  121 |   });
  122 | 
  123 |   test('данные из GET /news отображаются в разделе "Новости"', async ({ page }) => {
  124 |     logger.info('Fetch expected data via API (/news)');
  125 |     const apiContext = await request.newContext({ baseURL: testData.apiBaseUrl });
  126 | 
  127 |     const loginRes = await apiContext.post('/auth/login', {
  128 |       data: { email: testData.users.admin.email, password: testData.users.admin.password }
  129 |     });
  130 |     expect([200, 201]).toContain(loginRes.status());
  131 |     const token = extractJwtFromText(await loginRes.text());
  132 | 
  133 |     const newsRes = await apiContext.get('/news', {
  134 |       headers: { Authorization: `Bearer ${token}` }
  135 |     });
  136 |     expect(newsRes.status()).toBe(200);
  137 | 
  138 |     const newsPayload = await newsRes.json();
  139 |     const newsList = normalizeListPayload(newsPayload);
  140 |     expect(newsList.length).toBeGreaterThan(0);
  141 | 
  142 |     const firstNews = newsList.find((n) => typeof n.title === 'string') ?? newsList[0];
  143 |     const expectedTitle = typeof firstNews.title === 'string' ? firstNews.title : undefined;
  144 | 
  145 |     logger.info('Open UI and navigate to News');
  146 |     const newsPage = new NewsPage(page);
  147 |     await newsPage.openFromMenu();
  148 |     await newsPage.expectContentVisible();
  149 | 
  150 |     if (expectedTitle) {
  151 |       await expect(page.getByText(expectedTitle, { exact: false })).toBeVisible();
  152 |     } else {
  153 |       await expect(newsPage.tableOrList.first()).toBeVisible();
  154 |     }
  155 | 
  156 |     await apiContext.dispose();
  157 |   });
  158 | 
  159 |   test('данные из GET /time-tracking/my отображаются в "Мое рабочее время" (минимальная проверка)', async ({ page }) => {
  160 |     logger.info('Fetch expected data via API (/time-tracking/my)');
  161 |     const apiContext = await request.newContext({ baseURL: testData.apiBaseUrl });
  162 | 
  163 |     const loginRes = await apiContext.post('/auth/login', {
  164 |       data: { email: testData.users.admin.email, password: testData.users.admin.password }
  165 |     });
  166 |     expect([200, 201]).toContain(loginRes.status());
  167 |     const token = extractJwtFromText(await loginRes.text());
  168 | 
  169 |     const myRes = await apiContext.get('/time-tracking/my', {
  170 |       headers: { Authorization: `Bearer ${token}` }
  171 |     });
  172 |     expect(myRes.status()).toBe(200);
  173 | 
  174 |     const myPayload = await myRes.json();
  175 |     const entries = normalizeListPayload(myPayload);
  176 | 
  177 |     logger.info('Open UI and navigate to My Work Time');
  178 |     const myWorkTimePage = new MyWorkTimePage(page);
  179 |     await myWorkTimePage.openFromMenu();
  180 |     await myWorkTimePage.expectTableVisible();
  181 | 
  182 |     // В UI формат может отличаться (даты/часы/проекты), поэтому базово проверяем:
  183 |     // - если есть записи в API, то UI таблица должна содержать хотя бы одно числовое значение часов или дату.
  184 |     if (entries.length > 0) {
  185 |       const first = entries[0] ?? {};
  186 |       const expectedHours =
  187 |         typeof first.hours === 'number' ? String(first.hours) : typeof first.time === 'number' ? String(first.time) : undefined;
  188 |       const expectedDateIso = typeof first.date === 'string' ? first.date : undefined;
  189 |       const expectedDateRu = expectedDateIso ? isoToRuDate(expectedDateIso) : undefined;
  190 | 
  191 |       if (expectedHours) {
  192 |         await expect(page.getByText(expectedHours, { exact: false })).toBeVisible();
  193 |       } else if (expectedDateRu) {
> 194 |         await expect(page.getByText(expectedDateRu, { exact: false })).toBeVisible();
      |                                                                        ^ Error: expect(locator).toBeVisible() failed
  195 |       } else {
  196 |         await expect(myWorkTimePage.table.first()).toBeVisible();
  197 |       }
  198 |     } else {
  199 |       await expect(myWorkTimePage.table.first()).toBeVisible();
  200 |     }
  201 | 
  202 |     await apiContext.dispose();
  203 |   });
  204 | });
  205 | 
  206 | 
```