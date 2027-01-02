import { Account } from '@/db'
import generator, { Entity } from 'megalodon'
import { createContext, useContext, useState } from 'react'

type ListsType = { [accountId: number]: Array<Entity.List> }

type Context = {
  lists: ListsType
  reloadLists: (account: Account) => Promise<void>
  createList: (account: Account, title: string) => Promise<void>
  updateList: (account: Account, listId: string, title: string) => Promise<void>
  deleteList: (account: Account, listId: string) => Promise<void>
}

const ListsContext = createContext<Context>({
  lists: {},
  reloadLists: async () => {},
  createList: async () => {},
  updateList: async () => {},
  deleteList: async () => {}
})

ListsContext.displayName = 'ListsContext'

export const useLists = () => {
  return useContext(ListsContext)
}

type Props = {
  children: React.ReactNode
}

const generateClient = (account: Account) => generator(account.sns, account.url, account.access_token, 'Whalebird')

const sortByTitle = (lists: Array<Entity.List>) => [...lists].sort((a, b) => a.title.localeCompare(b.title))

export const ListsProvider: React.FC<Props> = ({ children }) => {
  const [lists, setLists] = useState<ListsType>({})

  const reloadLists = async (account: Account) => {
    const res = await generateClient(account).getLists()
    setLists(current => ({ ...current, [account.id]: sortByTitle(res.data) }))
  }

  const createList = async (account: Account, title: string) => {
    const res = await generateClient(account).createList(title)
    setLists(current => ({ ...current, [account.id]: sortByTitle([...(current[account.id] ?? []), res.data]) }))
  }

  const updateList = async (account: Account, listId: string, title: string) => {
    const res = await generateClient(account).updateList(listId, title)
    setLists(current => ({
      ...current,
      [account.id]: sortByTitle((current[account.id] ?? []).map(list => (list.id === listId ? res.data : list)))
    }))
  }

  const deleteList = async (account: Account, listId: string) => {
    await generateClient(account).deleteList(listId)
    setLists(current => ({ ...current, [account.id]: (current[account.id] ?? []).filter(list => list.id !== listId) }))
  }

  return <ListsContext.Provider value={{ lists, reloadLists, createList, updateList, deleteList }}>{children}</ListsContext.Provider>
}
