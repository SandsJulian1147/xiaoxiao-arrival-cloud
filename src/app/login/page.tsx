import { redirect } from "next/navigation";
import { getSimpleSession } from "@/lib/simple-session";
import { getMissingSupabaseAdminEnv } from "@/lib/supabase-admin";
import { loginWithInvite } from "./actions";

type Props = {
  searchParams?: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const session = await getSimpleSession();
  if (session) redirect("/");

  const params = await searchParams;
  const error = params?.error;
  const missingEnv = getMissingSupabaseAdminEnv();

  return (
    <main className="loginPage">
      <form action={loginWithInvite} className="loginCard">
        <div className="brand loginBrand">
          <div className="brandMark">小</div>
          <div>
            <strong>小小来临</strong>
            <span>输入家庭邀请码进入</span>
          </div>
        </div>

        {error ? (
          <p className="errorText">{error === "invite" ? "邀请码不对，再检查一下。" : "请选择妈妈或爸爸身份。"}</p>
        ) : null}

        {missingEnv.length ? (
          <p className="errorText">
            线上环境变量还没配置完整：{missingEnv.join("、")}。请在 Vercel 里补齐后重新部署。
          </p>
        ) : null}

        <label>
          家庭邀请码
          <input name="inviteCode" placeholder="例如：XIAO2026" required />
        </label>

        <label>
          我的身份
          <select name="role" required defaultValue="mother">
            <option value="mother">妈妈</option>
            <option value="father">爸爸</option>
          </select>
        </label>

        <label>
          昵称
          <input name="displayName" placeholder="例如：妈妈 / 爸爸" />
        </label>

        <button className="primaryButton" type="submit" disabled={missingEnv.length > 0}>进入家庭空间</button>
        <p className="hintText">当前默认邀请码是 XIAO2026。正式部署时可在环境变量里修改。</p>
      </form>
    </main>
  );
}
