export type CompanySettingsTheme = 'light' | 'dark';

export type CompanySettings = {
  id: number;
  company_name: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  theme: CompanySettingsTheme;
  logo_url: string | null;
  favicon_url: string | null;
  email: string | null;
  phone: string | null;
};

export type ApiCompanySettingsResponse = CompanySettings;
