export type AppLanguage = 'en' | 'bn';

export interface TranslationStrings {
  appName: string;
  splashTagline: string;
  brandTagline: string;
  primaryCta: string;
  secondaryCta: string;
  nav: {
    home: string;
    chat: string;
    tools: string;
    premium: string;
    profile: string;
  };
  home: {
    welcomePrefix: string;
    welcomeSubtitle: string;
    quickPromptPlaceholder: string;
    featureTitle: string;
    trendingTitle: string;
    cards: {
      chat: { title: string; desc: string };
      imageGen: { title: string; desc: string };
      voice: { title: string; desc: string };
      photoEditor: { title: string; desc: string };
      pdfTools: { title: string; desc: string };
      moreTools: { title: string; desc: string };
    };
  };
  chat: {
    title: string;
    newChat: string;
    history: string;
    placeholder: string;
    send: string;
    copy: string;
    copied: string;
    regenerate: string;
    share: string;
    emptyTitle: string;
    emptySubtitle: string;
    safeguardNote: string;
  };
  profile: {
    title: string;
    languageLabel: string;
    signInTitle: string;
    signOut: string;
    privacyPolicy: string;
    support: string;
    deleteAccount: string;
    replaySplash: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  en: {
    appName: 'AI Yesmin AI',
    splashTagline: 'Your Smart AI Assistant',
    brandTagline: 'Chat • Create • Edit • Explore',
    primaryCta: 'Start Chatting',
    secondaryCta: 'Explore AI Tools',
    nav: {
      home: 'Home',
      chat: 'Chat',
      tools: 'Tools',
      premium: 'Premium',
      profile: 'Profile',
    },
    home: {
      welcomePrefix: 'Welcome back',
      welcomeSubtitle: 'Chat in Bengali or English, inspect PDFs, edit photos, or launch hands-free voice.',
      quickPromptPlaceholder: 'Ask AI Yesmin AI anything...',
      featureTitle: 'AI Capabilities',
      trendingTitle: 'Trending AI Creations',
      cards: {
        chat: { title: 'AI Chat', desc: 'Streaming answers in Bengali & English' },
        imageGen: { title: 'Image Generator', desc: 'Style & aspect-ratio prompt studio' },
        voice: { title: 'Voice Assistant', desc: 'Continuous speech & natural voice' },
        photoEditor: { title: 'Photo Editor', desc: 'Filters, lighting, crop & export' },
        pdfTools: { title: 'PDF Tools', desc: 'Summarize & ask questions on PDFs' },
        moreTools: { title: 'More Tools', desc: 'Camera Vision, Memory & Android APK' },
      },
    },
    chat: {
      title: 'AI Chat',
      newChat: 'New Chat',
      history: 'History',
      placeholder: 'Message AI Yesmin AI in English or বাংলা...',
      send: 'Send',
      copy: 'Copy',
      copied: 'Copied',
      regenerate: 'Regenerate',
      share: 'Share',
      emptyTitle: 'Start a conversation with AI Yesmin AI',
      emptySubtitle: 'Ask questions, draft content, translate, or brainstorm in Bengali and English.',
      safeguardNote: 'AI responses may occasionally be inaccurate. Verify important medical, legal, or financial details.',
    },
    profile: {
      title: 'Profile & Settings',
      languageLabel: 'App Language',
      signInTitle: 'Account Profile',
      signOut: 'Sign Out',
      privacyPolicy: 'Privacy Policy & Disclosures',
      support: 'Help & Support',
      deleteAccount: 'Delete Local Account Data',
      replaySplash: 'Replay Splash Screen',
    },
  },
  bn: {
    appName: 'AI Yesmin AI',
    splashTagline: 'আপনার স্মার্ট এআই অ্যাসিস্ট্যান্ট',
    brandTagline: 'চ্যাট • তৈরি • এডিট • এক্সপ্লোর',
    primaryCta: 'চ্যাট শুরু করুন',
    secondaryCta: 'এআই টুলস দেখুন',
    nav: {
      home: 'হোম',
      chat: 'চ্যাট',
      tools: 'টুলস',
      premium: 'প্রিমিয়াম',
      profile: 'প্রোফাইল',
    },
    home: {
      welcomePrefix: 'স্বাগতম',
      welcomeSubtitle: 'বাংলা বা ইংরেজিতে চ্যাট করুন, পিডিএফ সারসংক্ষেপ দেখুন, ছবি এডিট করুন বা ভয়েস ব্যবহার করুন।',
      quickPromptPlaceholder: 'AI Yesmin AI-কে যেকোনো প্রশ্ন করুন...',
      featureTitle: 'এআই ফিচারসমূহ',
      trendingTitle: 'জনপ্রিয় এআই ক্রিয়েশন',
      cards: {
        chat: { title: 'এআই চ্যাট', desc: 'বাংলা ও ইংরেজিতে রিয়েল-টাইম উত্তর' },
        imageGen: { title: 'ইমেজ জেনারেটর', desc: 'স্টাইল ও রেশিও অনুযায়ী প্রম্পট স্টুডিও' },
        voice: { title: 'ভয়েস অ্যাসিস্ট্যান্ট', desc: 'মাইক্রোফোনে কথা বলুন ও শুনুন' },
        photoEditor: { title: 'ফটো এডিটর', desc: 'ফিল্টার, কালার ও ছবি এক্সপোর্ট' },
        pdfTools: { title: 'পিডিএফ টুলস', desc: 'ডকুমেন্ট সারসংক্ষেপ ও প্রশ্নোত্তর' },
        moreTools: { title: 'আরও টুলস', desc: 'ক্যামেরা ভিশন, মেমরি ও অ্যান্ড্রয়েড কোড' },
      },
    },
    chat: {
      title: 'এআই চ্যাট',
      newChat: 'নতুন চ্যাট',
      history: 'ইতিহাস',
      placeholder: 'বাংলায় বা ইংরেজিতে লিখুন...',
      send: 'পাঠান',
      copy: 'কপি',
      copied: 'কপি হয়েছে',
      regenerate: 'আবার তৈরি',
      share: 'শেয়ার',
      emptyTitle: 'AI Yesmin AI-এর সাথে কথোপকথন শুরু করুন',
      emptySubtitle: 'বাংলা ও ইংরেজিতে প্রশ্ন করুন, অনুবাদ করুন বা নতুন আইডিয়া খুঁজুন।',
      safeguardNote: 'এআই-এর উত্তর মাঝে মাঝে ভুল হতে পারে। গুরুত্বপূর্ণ তথ্য যাচাই করে নিন।',
    },
    profile: {
      title: 'প্রোফাইল ও সেটিংস',
      languageLabel: 'অ্যাপের ভাষা',
      signInTitle: 'অ্যাকাউন্ট প্রোফাইল',
      signOut: 'সাইন আউট',
      privacyPolicy: 'প্রাইভেসি পলিসি ও তথ্য সুরক্ষা',
      support: 'সাপোর্ট ও সাহায্য',
      deleteAccount: 'লোকাল অ্যাকাউন্ট ডেটা মুছুন',
      replaySplash: 'স্প্ল্যাশ স্ক্রিন দেখুন',
    },
  },
};
