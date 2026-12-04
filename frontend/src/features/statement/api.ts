import { api } from "@/api/axios"
import type { Page } from "@/types/common"
import type {
  ListStatementsParams,
  PublicBank,
  Statement,
  StatementRequest,
  StatementSummary,
} from "@/features/statement/types"

/**
 * Lists statements (newest period first), optionally filtered by year or by what they are attached to.
 *
 * @param params filter and pagination options
 */
export async function listStatements(params: ListStatementsParams = {}): Promise<Page<Statement>> {
  const { data } = await api.get<Page<Statement>>("/statements", { params })
  return data
}

/** Lists the years that have at least one statement, newest first. */
export async function getStatementYears(): Promise<number[]> {
  const { data } = await api.get<number[]>("/statements/years")
  return data
}

/** Fetches the headline numbers for the transparency page. */
export async function getStatementSummary(): Promise<StatementSummary> {
  const { data } = await api.get<StatementSummary>("/statements/summary")
  return data
}

/** Fetches the club's public bank account details. */
export async function getPublicBank(): Promise<PublicBank> {
  const { data } = await api.get<PublicBank>("/settings/bank/public")
  return data
}

/**
 * Creates a statement (staff).
 *
 * @param payload the statement fields, including the uploaded file's URL
 */
export async function createStatement(payload: StatementRequest): Promise<Statement> {
  const { data } = await api.post<Statement>("/statements", payload)
  return data
}

/**
 * Updates a statement (staff).
 *
 * @param id statement id
 * @param payload the updated statement fields
 */
export async function updateStatement(id: number, payload: StatementRequest): Promise<Statement> {
  const { data } = await api.put<Statement>(`/statements/${id}`, payload)
  return data
}

/**
 * Deletes a statement and its file (admin).
 *
 * @param id statement id
 */
export async function deleteStatement(id: number): Promise<void> {
  await api.delete(`/statements/${id}`)
}
