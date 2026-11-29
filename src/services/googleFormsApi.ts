import {
  buildCluisFormBatchUpdatePayload,
  CLUIS_DEFAULT_FORM_TITLE,
  type DriveFormSummary,
  type GoogleFormMetadata,
  type GoogleFormQuestionMeta,
  type GoogleFormRawResponse,
} from '../utils/googleFormsLogic';

export class GoogleApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'GoogleApiError';
    this.status = status;
  }
}

async function handleGoogleResponse<T>(res: Response, fallbackMsg: string): Promise<T> {
  if (!res.ok) {
    let detail = fallbackMsg;
    try {
      const errBody = (await res.json()) as {
        error?: { message?: string };
      };
      if (errBody?.error?.message) {
        detail = errBody.error.message;
      }
    } catch {
      // keep fallbackMsg
    }
    throw new GoogleApiError(detail, res.status);
  }
  return (await res.json()) as T;
}

export async function listDriveForms(
  accessToken: string,
): Promise<DriveFormSummary[]> {
  const query = "mimeType='application/vnd.google-apps.form' and trashed=false";
  const fields = 'files(id,name,modifiedTime,webViewLink)';
  const url =
    `https://www.googleapis.com/drive/v3/files` +
    `?q=${encodeURIComponent(query)}` +
    `&fields=${encodeURIComponent(fields)}` +
    `&orderBy=${encodeURIComponent('modifiedTime desc')}` +
    `&pageSize=25`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await handleGoogleResponse<{ files?: DriveFormSummary[] }>(
    res,
    'Não foi possível listar os formulários do Google Drive.',
  );

  return data.files ?? [];
}

interface RawGoogleFormApi {
  formId: string;
  info?: {
    title?: string;
    documentTitle?: string;
    description?: string;
  };
  responderUri?: string;
  items?: Array<{
    title?: string;
    questionItem?: {
      question?: {
        questionId?: string;
      };
    };
  }>;
}

function parseFormMetadata(raw: RawGoogleFormApi): GoogleFormMetadata {
  const questions: GoogleFormQuestionMeta[] = [];
  for (const item of raw.items ?? []) {
    const qId = item.questionItem?.question?.questionId;
    if (qId) {
      questions.push({
        questionId: qId,
        title: item.title?.trim() || 'Pergunta sem título',
      });
    }
  }

  return {
    formId: raw.formId,
    title:
      raw.info?.title?.trim() ||
      raw.info?.documentTitle?.trim() ||
      'Formulário sem título',
    description: raw.info?.description?.trim() || '',
    responderUri:
      raw.responderUri ||
      `https://docs.google.com/forms/d/${encodeURIComponent(raw.formId)}/viewform`,
    questions,
  };
}

export async function fetchGoogleFormMetadata(
  accessToken: string,
  formId: string,
): Promise<GoogleFormMetadata> {
  const safeFormId = encodeURIComponent(formId.trim());
  const res = await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const raw = await handleGoogleResponse<RawGoogleFormApi>(
    res,
    'Não foi possível carregar os detalhes deste Google Forms.',
  );

  return parseFormMetadata(raw);
}

export async function createCluisQuoteForm(
  accessToken: string,
  title = CLUIS_DEFAULT_FORM_TITLE,
): Promise<GoogleFormMetadata> {
  const cleanTitle = title.trim() || CLUIS_DEFAULT_FORM_TITLE;

  const createRes = await fetch('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      info: {
        title: cleanTitle,
        documentTitle: cleanTitle,
      },
    }),
  });

  const created = await handleGoogleResponse<RawGoogleFormApi>(
    createRes,
    'Não foi possível criar o formulário no Google Forms.',
  );

  const safeFormId = encodeURIComponent(created.formId.trim());
  const updateRes = await fetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildCluisFormBatchUpdatePayload()),
    },
  );

  await handleGoogleResponse<unknown>(
    updateRes,
    'O formulário foi criado, mas não foi possível adicionar as perguntas da cotação.',
  );

  return fetchGoogleFormMetadata(accessToken, created.formId);
}

export async function fetchGoogleFormResponses(
  accessToken: string,
  formId: string,
): Promise<GoogleFormRawResponse[]> {
  const safeFormId = encodeURIComponent(formId.trim());
  const res = await fetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}/responses`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  const data = await handleGoogleResponse<{
    responses?: GoogleFormRawResponse[];
  }>(res, 'Não foi possível carregar as respostas deste formulário.');

  const responses = data.responses ?? [];
  return [...responses].sort((a, b) => {
    const timeA = new Date(a.lastSubmittedTime || a.createTime || 0).getTime();
    const timeB = new Date(b.lastSubmittedTime || b.createTime || 0).getTime();
    return timeB - timeA;
  });
}
