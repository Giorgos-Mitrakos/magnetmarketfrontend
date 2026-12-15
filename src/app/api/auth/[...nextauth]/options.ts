
import { AuthOptions, DefaultUser, getServerSession } from 'next-auth'
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials"
import { storefrontFetch } from "@/lib/helpers/storefrontApi"

declare module "next-auth" {
  interface User extends DefaultUser {
    username: string; // the user will now have the property 
    jwt: string
  }
}

const authOptions: AuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    }),
    CredentialsProvider({
      // The name to display on the sign in form (e.g. 'Sign in with...')
      name: 'Credentials',
      // The credentials is used to generate a suitable form on the sign in page.
      // You can specify whatever fields you are expecting to be submitted.
      // e.g. domain, username, password, 2FA token, etc.
      // You can pass any HTML attribute to the <input> tag through the object.
      credentials: {
        username: { label: "Username", type: "text", placeholder: "jsmith" },
        password: { label: "Password", type: "password" },
        email: { label: "Email", type: "email" }
      },
      async authorize(credentials, req) {
        // console.log("credentials:", credentials)
        // You need to provide your own logic here that takes the credentials
        // submitted and returns either a object representing a user or value
        // that is false/null if the credentials are invalid.
        // e.g. return { id: 1, name: 'J Smith', email: 'jsmith@example.com' }
        // You can also use the `req` object to obtain additional parameters
        // (i.e., the request IP address)
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/local`, {
          method: 'POST',
          // Strapi v5: μόνο identifier + password (άγνωστα πεδία απορρίπτονται)
          body: JSON.stringify({
            identifier: credentials?.email,
            password: credentials?.password,
          }),
          headers: { "Content-Type": "application/json" }
        })
        const user = await res.json().catch(() => null)

        // If no error and we have user data, return it
        if (res.ok && user?.jwt) {
          return { id: user.user.id, username: user.user.username, email: user.user.email, jwt: user.jwt }
        }

        // Συγκεκριμένοι λόγοι αποτυχίας → κωδικός σφάλματος που διαβάζει η σελίδα σύνδεσης
        // (ό,τι πετάμε εδώ φτάνει στο signIn ως result.error)
        const message = String(user?.error?.message ?? '').toLowerCase()
        if (message.includes('not confirmed')) throw new Error('EmailNotConfirmed')
        if (message.includes('blocked')) throw new Error('AccountBlocked')

        // Λάθος email/κωδικός → 'CredentialsSignin'
        return null
      }
    }),
  ],
  // database: process.env.NEXT_PUBLIC_DATABASE_URL,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60 // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
  jwt: {
    secret: process.env.NEXTAUTH_SECRET,
    // encryption: true,
  },
  callbacks: {
    // (2026-12-15) Σύνδεση με Google → JWT του Strapi από το /storefront/auth/google
    // (το παλιό /api/auth/google/callback?access_token= δεν δουλεύει στο Strapi 5.6x).
    // Αν αποτύχει, η σύνδεση ΔΕΝ ολοκληρώνεται: επιστροφή στη φόρμα με μήνυμα.
    async signIn({ user, account }) {
      if (!account || account.provider === 'credentials') return true;
      if (account.provider !== 'google') return '/login?error=Callback';
      try {
        const data: any = await storefrontFetch('/storefront/auth/google', {
          method: 'POST',
          body: { idToken: account.id_token, clientId: process.env.GOOGLE_CLIENT_ID },
        });
        if (!data?.jwt || !data?.user?.id) throw new Error('χωρίς JWT στην απάντηση');
        (user as any).strapiJwt = data.jwt;
        (user as any).strapiId = data.user.id;
        (user as any).strapiUsername = data.user.username;
        return true;
      } catch (error: any) {
        const message = String(error?.message ?? error);
        console.error(`[auth] google: αποτυχία σύνδεσης στο Strapi (HTTP ${error?.status ?? '—'}) — ${message}`);
        if (/already taken/i.test(message)) return '/login?error=OAuthAccountNotLinked';
        if (/AccountBlocked/i.test(message)) return '/login?error=AccountBlocked';
        return '/login?error=Callback';
      }
    },
    async jwt({ token, user, account, profile, session }) {
      const isSignIn = user ? true : false;

      // (2026-12-15) Google: το JWT του Strapi το πήρε ήδη το callbacks.signIn (στο user)
      if (isSignIn && account && account.provider !== "credentials") {
        token.jwt = (user as any)?.strapiJwt;
        token.id = (user as any)?.strapiId;
        if ((user as any)?.strapiUsername && !token.name) token.name = (user as any).strapiUsername;
      }

      if (account && account.provider === 'credentials') {
        token.jwt = user?.jwt;
        token.id = user?.id;
        token.name = user?.username;
      }

      // (2026-12-15) Session χωρίς JWT του Strapi (π.χ. παλιά αποτυχημένη σύνδεση Google) δεν
      // χρησιμεύει σε τίποτα: το λάθος εδώ κάνει το next-auth να σβήσει το cookie → ο πελάτης
      // βλέπει ότι είναι αποσυνδεδεμένος και ξανασυνδέεται, αντί για «Δεν φορτώθηκαν οι παραγγελίες».
      if (!(token as any).jwt) {
        throw new Error('NoStrapiJwt');
      }

      return Promise.resolve(token);
    },
    async session({ session, token }) {
      // (2026-12-14) Ασφάλεια: στον browser (useSession / /api/auth/session) πηγαίνουν
      // ΜΟΝΟ id, όνομα, email. Το JWT του Strapi μένει στο κρυπτογραφημένο httpOnly
      // cookie του next-auth και διαβάζεται μόνο στον server (lib/helpers/accountSession.ts).
      // Πριν έφευγε ολόκληρο το token (με το jwt) — ένα XSS θα μπορούσε να το κλέψει
      // και να μπαίνει στον λογαριασμό του πελάτη για 30 ημέρες.
      session.user = {
        id: (token as any).id ?? token.sub ?? null,
        name: token.name ?? null,
        email: token.email ?? null,
      } as any;

      return Promise.resolve(session);
    }
  },
  pages: {
    signIn: '/login',
    // (2026-12-15) Λάθη σύνδεσης (π.χ. Google χωρίς JWT του Strapi) → φόρμα σύνδεσης με μήνυμα
    error: '/login',
  },
}

const  getSession = () => getServerSession(authOptions)

export { authOptions, getSession }