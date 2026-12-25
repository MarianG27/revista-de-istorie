/* Singurul loc unde se configurează legătura cu Supabase.
   Cheia de mai jos este cheia publică "anon": este gândită să fie vizibilă în browser,
   iar drepturile reale sunt date de regulile RLS din baza de date.
   NU pune niciodată aici cheia "service_role". */
window.REVISTA_CONFIG = {
    SUPABASE_URL: "https://vkulkgccczdvvjweduos.supabase.co",
    SUPABASE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZrdWxrZ2NjY3pkdnZqd2VkdW9zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMzNTE1NTEsImV4cCI6MjA5ODkyNzU1MX0.FttuCZisUYebymZZgIZ75YSB12CrNXZh4naJzbVSn8E",
    BUCKET: "imagini-articole",
    TIMP_MAXIM_MS: 12000,
    STATISTICI_LOCAL: false   /* true = numără și vizitele de pe localhost (doar pentru teste) */
};
