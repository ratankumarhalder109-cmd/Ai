import {
  AssistantApiResponse,
  ContactEntry,
  ExecutedActionInfo,
  PendingConfirmation,
} from '../types/assistant';

export interface CommandExecutionResult {
  actionInfo?: ExecutedActionInfo;
  nextPendingConfirmation: PendingConfirmation | null;
  navigateTab?: 'assistant' | 'memory' | 'vision' | 'android' | 'settings';
}

export function resolveCommandAction(
  resp: AssistantApiResponse,
  contacts: ContactEntry[],
  currentPending: PendingConfirmation | null
): CommandExecutionResult {
  // Handle confirmation response to a previously staged call/message
  if (currentPending && resp.actionCategory === 'SYSTEM_ACTION') {
    if (resp.confirmationDecision === 'CONFIRMED') {
      if (currentPending.actionCategory === 'CALL_CONTACT') {
        const cleanNum = (currentPending.phoneNumber || '').replace(/[^\d+]/g, '');
        return {
          nextPendingConfirmation: null,
          actionInfo: {
            category: 'CALL_CONTACT',
            label: `Calling ${currentPending.contactName}`,
            detail: cleanNum
              ? `tel:${cleanNum} intent dispatched (Android ACTION_CALL with CALL_PHONE permission)`
              : `No phone number saved for ${currentPending.contactName}`,
            status: cleanNum ? 'executed' : 'restricted',
            externalUrl: cleanNum ? `tel:${cleanNum}` : undefined,
          },
        };
      }
      if (currentPending.actionCategory === 'SEND_MESSAGE') {
        const cleanDigits = (currentPending.phoneNumber || '').replace(/\D/g, '');
        const encodedText = encodeURIComponent(currentPending.messageText || '');
        const waUrl = cleanDigits
          ? `https://wa.me/${cleanDigits}?text=${encodedText}`
          : `https://wa.me/?text=${encodedText}`;
        return {
          nextPendingConfirmation: null,
          actionInfo: {
            category: 'SEND_MESSAGE',
            label: `WhatsApp to ${currentPending.contactName}`,
            detail: `"${currentPending.messageText || ''}" — ready via supported WhatsApp intent`,
            status: 'executed',
            externalUrl: waUrl,
          },
        };
      }
    }

    if (resp.confirmationDecision === 'CANCELLED') {
      return {
        nextPendingConfirmation: null,
        actionInfo: {
          category: 'SYSTEM_ACTION',
          label: 'Action Cancelled',
          detail: `${currentPending.summary} was cancelled by user.`,
          status: 'cancelled',
        },
      };
    }
  }

  switch (resp.actionCategory) {
    case 'CALL_CONTACT': {
      const targetName = resp.contactName || 'Unknown Contact';
      const matched = contacts.find(
        (c) =>
          c.name.toLowerCase() === targetName.toLowerCase() ||
          c.name.toLowerCase().includes(targetName.toLowerCase()) ||
          (c.relation && c.relation.toLowerCase() === targetName.toLowerCase())
      );
      const resolvedPhone = resp.phoneNumber || matched?.phone || '';
      const resolvedName = matched?.name || targetName;

      if (!resolvedPhone) {
        return {
          nextPendingConfirmation: null,
          actionInfo: {
            category: 'CALL_CONTACT',
            label: `Contact Not Found: ${resolvedName}`,
            detail: 'Add this contact in Settings > Contacts Directory or grant READ_CONTACTS on Android.',
            status: 'restricted',
          },
        };
      }

      const pending: PendingConfirmation = {
        id: `conf_${Date.now()}`,
        actionCategory: 'CALL_CONTACT',
        contactName: resolvedName,
        phoneNumber: resolvedPhone,
        summary: `Call ${resolvedName} (${resolvedPhone})`,
      };

      return {
        nextPendingConfirmation: pending,
        actionInfo: {
          category: 'CALL_CONTACT',
          label: `Confirm Call: ${resolvedName}`,
          detail: `Phone: ${resolvedPhone} · Say "Yes" or tap Confirm to place call`,
          status: 'awaiting_confirmation',
        },
      };
    }

    case 'SEND_MESSAGE': {
      const targetName = resp.contactName || 'Recipient';
      const matched = contacts.find(
        (c) =>
          c.name.toLowerCase() === targetName.toLowerCase() ||
          c.name.toLowerCase().includes(targetName.toLowerCase())
      );
      const resolvedPhone = resp.phoneNumber || matched?.phone || '';
      const resolvedName = matched?.name || targetName;
      const msgBody = resp.messageText || '';

      const pending: PendingConfirmation = {
        id: `conf_${Date.now()}`,
        actionCategory: 'SEND_MESSAGE',
        contactName: resolvedName,
        phoneNumber: resolvedPhone,
        messageText: msgBody,
        summary: `WhatsApp message to ${resolvedName}: "${msgBody}"`,
      };

      return {
        nextPendingConfirmation: pending,
        actionInfo: {
          category: 'SEND_MESSAGE',
          label: `Confirm WhatsApp: ${resolvedName}`,
          detail: `"${msgBody}" · Say "Yes" or tap Confirm to open WhatsApp`,
          status: 'awaiting_confirmation',
        },
      };
    }

    case 'PLAY_YOUTUBE': {
      const query = resp.youtubeQuery || resp.appName || 'Trending Music';
      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      return {
        nextPendingConfirmation: null,
        actionInfo: {
          category: 'PLAY_YOUTUBE',
          label: `YouTube Search: ${query}`,
          detail: 'Uses Android ACTION_SEARCH / YouTube Intent on device; click link to open in browser.',
          status: 'executed',
          externalUrl: ytUrl,
        },
      };
    }

    case 'OPEN_APP': {
      const app = resp.appName || 'Application';
      const normalized = app.toLowerCase();
      let webEquivalent: string | undefined;
      if (normalized.includes('youtube')) webEquivalent = 'https://www.youtube.com';
      else if (normalized.includes('whatsapp')) webEquivalent = 'https://web.whatsapp.com';
      else if (normalized.includes('gmail') || normalized.includes('mail'))
        webEquivalent = 'https://mail.google.com';
      else if (normalized.includes('maps')) webEquivalent = 'https://maps.google.com';

      return {
        nextPendingConfirmation: null,
        actionInfo: {
          category: 'OPEN_APP',
          label: `Open App: ${app}`,
          detail:
            'Android uses PackageManager.getLaunchIntentForPackage() with <queries> manifest visibility.',
          status: 'executed',
          externalUrl: webEquivalent,
        },
      };
    }

    case 'CAMERA':
      return {
        nextPendingConfirmation: null,
        navigateTab: 'vision',
        actionInfo: {
          category: 'CAMERA',
          label: 'Camera Vision Mode',
          detail: 'Switching to Vision module. Camera permission required for live frame capture.',
          status: 'executed',
        },
      };

    case 'IMAGE_ANALYSIS':
      return {
        nextPendingConfirmation: null,
        navigateTab: 'vision',
        actionInfo: {
          category: 'IMAGE_ANALYSIS',
          label: 'Photo Analysis Ready',
          detail: 'Open Vision tab to upload or capture an image for Gemini multimodal analysis.',
          status: 'executed',
        },
      };

    case 'MEMORY':
      return {
        nextPendingConfirmation: null,
        actionInfo: {
          category: 'MEMORY',
          label: 'Memory Updated',
          detail: resp.memoryFact
            ? `Stored: "${resp.memoryFact}"`
            : 'Memory store synchronized.',
          status: 'executed',
        },
      };

    case 'SETTINGS':
      return {
        nextPendingConfirmation: null,
        navigateTab: 'settings',
        actionInfo: {
          category: 'SETTINGS',
          label: 'Assistant Settings',
          detail: 'Opening isolated Gemini and ElevenLabs configuration.',
          status: 'executed',
        },
      };

    default:
      return {
        nextPendingConfirmation: currentPending,
      };
  }
}
