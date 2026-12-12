import JSZip from 'jszip';
import { AndroidProjectFile, GRADLE_AND_MANIFEST_FILES } from './gradleAndManifestFiles';
import { KOTLIN_BACKEND_AND_BILLING_FILES } from './kotlinBackendAndBillingFiles';
import { KOTLIN_CORE_FILES } from './kotlinCoreFiles';
import { KOTLIN_FEATURE_FILES } from './kotlinFeatureFiles';
import { KOTLIN_UI_FILES } from './kotlinUiFiles';

export type { AndroidProjectFile };

export const ALL_ANDROID_FILES: AndroidProjectFile[] = [
  ...GRADLE_AND_MANIFEST_FILES,
  ...KOTLIN_BACKEND_AND_BILLING_FILES,
  ...KOTLIN_CORE_FILES,
  ...KOTLIN_FEATURE_FILES,
  ...KOTLIN_UI_FILES,
];

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();
  for (const file of ALL_ANDROID_FILES) {
    zip.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'AI-Yesmin-AI-Android.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
