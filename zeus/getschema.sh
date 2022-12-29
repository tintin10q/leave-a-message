#!/bin/bash

defaultgraphql="https://wevybe.hasura.app/v1/graphql"

if [ $# -eq 0 ]
  then
    echo "No graphql link supplied as first argument going with default of $defaultgraphql" 1>&2
fi

download_to="$(dirname $0)//.."

echo "Saving at $download_to" 1>&2


unset password &&
read -p 'Type your password:' -s password &&
echo 1>&2
zeus $defaultgraphql $download_to --subscriptions graphql-ws --typescript --header="x-hasura-admin-secret:$password"

