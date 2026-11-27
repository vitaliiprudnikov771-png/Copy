from pathlib import Path

ROOT = Path.cwd()


def replace_once(relative_path: str, old: str, new: str) -> None:
    path = ROOT / relative_path
    source = path.read_text(encoding="utf-8")
    count = source.count(old)
    if count != 1:
        raise SystemExit(
            f"Expected one match in {relative_path}, found {count}; refusing partial edit."
        )
    path.write_text(source.replace(old, new, 1), encoding="utf-8")


replace_once(
    "src/components/AboutView.tsx",
    "  FileText,\n  Github,\n  MessageCircle,\n",
    "",
)
replace_once(
    "src/components/AboutView.tsx",
    "  DEVELOPER_AVATAR,\n  DEVELOPER_HANDLE,\n  DEVELOPER_NAME,\n  DEVELOPER_URL,\n  DISCORD_INVITE_URL,\n  GITHUB_REPO,\n  GITHUB_REPO_URL,\n  GITHUB_RELEASES_PAGE,\n  QQ_GROUP_ID,",
    "  DEVELOPER_HANDLE,\n  DEVELOPER_NAME,\n  QQ_GROUP_ID,",
)
replace_once(
    "src/components/AboutView.tsx",
    "  /** GitHub 头像拉不到（离线 / 被墙）时退回首字母，不留一个破图 */\n  const [avatarOk, setAvatarOk] = useState(true);\n",
    "",
)
replace_once(
    "src/components/AboutView.tsx",
    """          {/* 开发者 */}
          <Group label={t('about.sectionDeveloper')}>
            <button
              type="button"
              onClick={() => openExternal(DEVELOPER_URL)}
              className="list-row"
            >
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[16px] bg-accent-soft">
                {/* 首字母常驻当底：头像拉不到（离线 / 被墙）时不会留一个空白方块 */}
                <span className="text-[17px] font-semibold text-accent">
                  {DEVELOPER_NAME.slice(0, 1).toUpperCase()}
                </span>
                {avatarOk && (
                  <img
                    src={DEVELOPER_AVATAR}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={() => setAvatarOk(false)}
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="list-title truncate">{DEVELOPER_NAME}</span>
                <span className="list-subtitle truncate">{t('about.role')}</span>
                <span className="mt-0.5 block truncate text-[12px] tabular-nums text-faint">
                  @{DEVELOPER_HANDLE}
                </span>
              </span>
              <ExternalLink size={20} className="shrink-0 text-faint" />
            </button>
          </Group>

          {/* 讨论：Discord 全语言常驻，QQ 群只对简中开放 */}
          <Group label={t('about.sectionCommunity')}>
            <Row
              icon={<MessageCircle size={22} />}
              title={t('settings.discord')}
              subtitle={t('settings.discordHint')}
              onClick={() => openExternal(DISCORD_INVITE_URL)}
              trailing={<ExternalLink size={22} className="shrink-0 text-faint" />}
            />
            {showQq && qqLink && (
              <Row
                icon={<Users size={22} />}
                title={t('settings.qq')}
                subtitle={t('settings.qqHint', { id: QQ_GROUP_ID })}
                onClick={() => openExternal(qqLink)}
                trailing={<ExternalLink size={22} className="shrink-0 text-faint" />}
              />
            )}
          </Group>
""",
    """          {/* Maintainer: displayed as plain text, without an external profile link */}
          <Group label={t('about.sectionDeveloper')}>
            <div className="list-row">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-accent-soft">
                <span className="text-[17px] font-semibold text-accent">
                  {DEVELOPER_NAME.slice(0, 1).toUpperCase()}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="list-title truncate">{DEVELOPER_NAME}</span>
                <span className="list-subtitle truncate">{t('about.role')}</span>
                <span className="mt-0.5 block truncate text-[12px] tabular-nums text-faint">
                  @{DEVELOPER_HANDLE}
                </span>
              </span>
            </div>
          </Group>

          {/* QQ 群仍仅对简中界面开放 */}
          {showQq && qqLink && (
            <Group label={t('about.sectionCommunity')}>
              <Row
                icon={<Users size={22} />}
                title={t('settings.qq')}
                subtitle={t('settings.qqHint', { id: QQ_GROUP_ID })}
                onClick={() => openExternal(qqLink)}
                trailing={<ExternalLink size={22} className="shrink-0 text-faint" />}
              />
            </Group>
          )}
""",
)
replace_once(
    "src/components/AboutView.tsx",
    """          {/* 项目 */}
          <Group label={t('about.sectionProject')}>
            <Row
              icon={<Github size={22} />}
              title={t('settings.github')}
              subtitle={`github.com/${GITHUB_REPO}`}
              onClick={() => openExternal(GITHUB_REPO_URL)}
              trailing={<ExternalLink size={22} className="shrink-0 text-faint" />}
            />
            <Row
              icon={<FileText size={22} />}
              title={t('about.changelog')}
              subtitle={t('about.changelogHint')}
              onClick={() => openExternal(GITHUB_RELEASES_PAGE)}
              trailing={<ExternalLink size={22} className="shrink-0 text-faint" />}
            />
            <ExpanderRow
""",
    """          {/* 项目说明 */}
          <Group label={t('about.sectionProject')}>
            <ExpanderRow
""",
)
replace_once(
    "src/config/app.ts",
    """/** GitHub Handle（带 @ 的展示形式由界面拼，这里只存原始账号名） */
export const DEVELOPER_HANDLE = GITHUB_OWNER;
export const DEVELOPER_NAME = 'Dhiko';
export const DEVELOPER_URL = `https://github.com/${DEVELOPER_HANDLE}`;
/** 头像走 GitHub 公共头像，离线时由界面回退成首字母 */
export const DEVELOPER_AVATAR = `https://github.com/${DEVELOPER_HANDLE}.png?size=160`;""",
    """/** ChesStars 本站维护者信息（不链接到外部个人资料） */
export const DEVELOPER_HANDLE = 'vitaliiprudnikov771-png';
export const DEVELOPER_NAME = 'Andrey';""",
)

locale_replacements = {
    "src/i18n/locales/en.json": {
        '"about.sectionDeveloper": "Developer"': '"about.sectionDeveloper": "Maintainer"',
        '"about.role": "Solo developer · data curation"': '"about.role": "ChesStars customization & maintenance"',
    },
    "src/i18n/locales/zh-CN.json": {
        '"about.sectionDeveloper": "开发者"': '"about.sectionDeveloper": "维护者"',
        '"about.role": "独立开发 · 数据整理"': '"about.role": "ChesStars 定制与维护"',
    },
    "src/i18n/locales/zh-TW.json": {
        '"about.sectionDeveloper": "開發者"': '"about.sectionDeveloper": "維護者"',
        '"about.role": "獨立開發 · 資料整理"': '"about.role": "ChesStars 客製與維護"',
    },
}
for relative_path, replacements in locale_replacements.items():
    for old, new in replacements.items():
        replace_once(relative_path, old, new)

print("Applied ChesStars site customizations.")
